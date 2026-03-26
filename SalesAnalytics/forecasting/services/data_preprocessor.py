
import pandas as pd
import numpy as np
from analysis.models import SalesRecord


class DataPreprocessor:
    def __init__(self, file_id):
        self.file_id = file_id
        self.queryset = SalesRecord.objects.filter(uploaded_file_id=file_id)

    def get_aggregated_data(self, target='total_revenue', filters=None):
        """
        Lấy dữ liệu từ DB và gom nhóm theo thời gian (daily/weekly/monthly).
        Guardrail:
        - Nếu daily mà khoảng trống quá nhiều -> chuyển sang weekly để ML ổn định.
        """
        # 1) map target -> cột DB
        if target in ['revenue', 'total_revenue']:
            target_db_col = 'total_revenue'
        elif target == 'quantity':
            target_db_col = 'quantity'
        elif target == 'profit':
            target_db_col = 'total_profit'
        else:
            target_db_col = 'total_revenue'

        # 2) filters
        data_query = self.queryset
        if filters:
            if filters.get('region'):
                data_query = data_query.filter(region__icontains=filters['region'])
            if filters.get('category'):
                data_query = data_query.filter(category__icontains=filters['category'])

        # 3) fetch raw
        raw_data = list(data_query.values('order_date', target_db_col))
        df = pd.DataFrame(raw_data)

        if df.empty:
            return pd.DataFrame(), 'monthly'

        # 4) normalize columns
        df.rename(columns={'order_date': 'ds', target_db_col: 'y'}, inplace=True)
        df['ds'] = pd.to_datetime(df['ds'])
        df['y'] = df['y'].astype(float)

        # sort theo thời gian để chắc chắn
        df = df.sort_values('ds')

        # 5) chọn frequency theo thời lượng
        min_date = df['ds'].min()
        max_date = df['ds'].max()
        duration_days = (max_date - min_date).days

        if duration_days <= 180:
            freq_type = 'daily'
            pandas_freq = 'D'
        elif duration_days <= 730:
            freq_type = 'weekly'
            pandas_freq = 'W-MON'
        else:
            freq_type = 'monthly'
            pandas_freq = 'MS'

        # 6) aggregation
        df = df.set_index('ds')
        df_agg = df['y'].resample(pandas_freq).sum()

        # ---------------- GUARDRAIL #1 ----------------
        # Nếu daily có quá nhiều khoảng trống -> chuyển weekly
        # (Ở đây dùng missing_ratio trước khi fillna(0))
        missing_ratio = float(df_agg.isna().mean()) if len(df_agg) > 0 else 0.0

        if freq_type == 'daily' and missing_ratio > 0.35:
            freq_type = 'weekly'
            pandas_freq = 'W-MON'
            df_agg = df['y'].resample(pandas_freq).sum()
        # ------------------------------------------------

        # fill gaps
        df_agg = df_agg.fillna(0)

        df_result = df_agg.reset_index()
        df_result.columns = ['ds', 'y']

        return df_result, freq_type

    def create_features(self, df, freq_type):
        """
        Feature engineering.
        Guardrail:
        - Monthly chỉ tạo lag_12/diff_12 khi đủ dài để tránh dropna mất quá nhiều.
        """
        df = df.copy()

        # time features
        df['month'] = df['ds'].dt.month
        df['year'] = df['ds'].dt.year
        df['month_sin'] = np.sin(2 * np.pi * df['month'] / 12)
        df['month_cos'] = np.cos(2 * np.pi * df['month'] / 12)

        if freq_type == 'daily':
            df['day_of_week'] = df['ds'].dt.dayofweek
            df['day_of_year'] = df['ds'].dt.dayofyear

            df['dow_sin'] = np.sin(2 * np.pi * df['day_of_week'] / 7)
            df['dow_cos'] = np.cos(2 * np.pi * df['day_of_week'] / 7)
            df['doy_sin'] = np.sin(2 * np.pi * df['day_of_year'] / 365.25)
            df['doy_cos'] = np.cos(2 * np.pi * df['day_of_year'] / 365.25)

            df['lag_1'] = df['y'].shift(1)
            df['lag_7'] = df['y'].shift(7)
            df['ma_7'] = df['y'].rolling(window=7, min_periods=1).mean().shift(1)

            df['trend'] = np.arange(len(df))
            df['y_diff'] = df['y'].diff(1)
            df['y_diff_7'] = df['y'].diff(7)

        elif freq_type == 'weekly':
            try:
                df['week_of_year'] = df['ds'].dt.isocalendar().week.astype(int)
            except (AttributeError, TypeError):
                df['week_of_year'] = df['ds'].dt.week.astype(int)

            df['week_sin'] = np.sin(2 * np.pi * df['week_of_year'] / 52)
            df['week_cos'] = np.cos(2 * np.pi * df['week_of_year'] / 52)

            df['lag_1'] = df['y'].shift(1)
            df['lag_4'] = df['y'].shift(4)
            df['ma_4'] = df['y'].rolling(window=4, min_periods=1).mean().shift(1)

            df['trend'] = np.arange(len(df))
            df['y_diff'] = df['y'].diff(1)
            df['y_diff_4'] = df['y'].diff(4)

        else:
            df['quarter'] = df['ds'].dt.quarter
            df['quarter_sin'] = np.sin(2 * np.pi * df['quarter'] / 4)
            df['quarter_cos'] = np.cos(2 * np.pi * df['quarter'] / 4)

            df['lag_1'] = df['y'].shift(1)
            df['ma_3'] = df['y'].rolling(window=3, min_periods=1).mean().shift(1)

            df['trend'] = np.arange(len(df))
            df['y_diff'] = df['y'].diff(1)

            # ---------------- GUARDRAIL #2 ----------------
            # chỉ tạo lag_12/diff_12 khi đủ dài để tránh dropna mất 12 điểm đầu
            if len(df) >= 24:
                df['lag_12'] = df['y'].shift(12)
                df['y_diff_12'] = df['y'].diff(12)
            # ------------------------------------------------

        df_clean = df.dropna()

        feature_cols = [c for c in df_clean.columns if c not in ['ds', 'y']]

        # remove variance=0 cols
        cols_to_remove = []
        for col in feature_cols:
            try:
                col_var = df_clean[col].var()
                if pd.isna(col_var) or col_var == 0:
                    cols_to_remove.append(col)
            except (TypeError, ValueError):
                pass

        for col in cols_to_remove:
            if col in feature_cols:
                feature_cols.remove(col)
            if col in df_clean.columns:
                df_clean = df_clean.drop(columns=[col])

        return df_clean, feature_cols

    def prepare_next_step_features(self, next_date, history_values, feature_names, freq_type):
        """
        Logic giữ nguyên như bạn đang làm (ổn).
        """
        row = {}

        row['month'] = next_date.month
        row['year'] = next_date.year

        if 'month_sin' in feature_names:
            row['month_sin'] = np.sin(2 * np.pi * next_date.month / 12)
        if 'month_cos' in feature_names:
            row['month_cos'] = np.cos(2 * np.pi * next_date.month / 12)

        if freq_type == 'daily':
            if 'day_of_week' in feature_names:
                row['day_of_week'] = next_date.weekday()
            if 'day_of_year' in feature_names:
                row['day_of_year'] = next_date.timetuple().tm_yday

            if 'dow_sin' in feature_names:
                row['dow_sin'] = np.sin(2 * np.pi * next_date.weekday() / 7)
            if 'dow_cos' in feature_names:
                row['dow_cos'] = np.cos(2 * np.pi * next_date.weekday() / 7)

            doy = next_date.timetuple().tm_yday
            if 'doy_sin' in feature_names:
                row['doy_sin'] = np.sin(2 * np.pi * doy / 365.25)
            if 'doy_cos' in feature_names:
                row['doy_cos'] = np.cos(2 * np.pi * doy / 365.25)

        elif freq_type == 'weekly':
            try:
                week_num = next_date.isocalendar()[1]
            except Exception:
                week_num = int(next_date.strftime('%U')) or 1

            if 'week_of_year' in feature_names:
                row['week_of_year'] = week_num
            if 'week_sin' in feature_names:
                row['week_sin'] = np.sin(2 * np.pi * week_num / 52)
            if 'week_cos' in feature_names:
                row['week_cos'] = np.cos(2 * np.pi * week_num / 52)

        else:
            quarter = (next_date.month - 1) // 3 + 1
            if 'quarter' in feature_names:
                row['quarter'] = quarter
            if 'quarter_sin' in feature_names:
                row['quarter_sin'] = np.sin(2 * np.pi * quarter / 4)
            if 'quarter_cos' in feature_names:
                row['quarter_cos'] = np.cos(2 * np.pi * quarter / 4)

        def get_lag(n):
            return history_values[-n] if len(history_values) >= n else 0.0

        if 'lag_1' in feature_names:
            row['lag_1'] = get_lag(1)
        if 'lag_7' in feature_names:
            row['lag_7'] = get_lag(7)
        if 'lag_4' in feature_names:
            row['lag_4'] = get_lag(4)
        if 'lag_12' in feature_names:
            row['lag_12'] = get_lag(12)

        def get_ma(window):
            if len(history_values) >= window:
                return float(np.mean(history_values[-window:]))
            elif len(history_values) > 0:
                return float(np.mean(history_values))
            return 0.0

        if 'ma_7' in feature_names:
            row['ma_7'] = get_ma(7)
        if 'ma_4' in feature_names:
            row['ma_4'] = get_ma(4)
        if 'ma_3' in feature_names:
            row['ma_3'] = get_ma(3)

        if 'trend' in feature_names:
            row['trend'] = len(history_values)

        if 'y_diff' in feature_names:
            row['y_diff'] = history_values[-1] - history_values[-2] if len(history_values) >= 2 else 0.0
        if 'y_diff_7' in feature_names:
            row['y_diff_7'] = history_values[-1] - history_values[-8] if len(history_values) >= 8 else 0.0
        if 'y_diff_4' in feature_names:
            row['y_diff_4'] = history_values[-1] - history_values[-5] if len(history_values) >= 5 else 0.0
        if 'y_diff_12' in feature_names:
            row['y_diff_12'] = history_values[-1] - history_values[-13] if len(history_values) >= 13 else 0.0

        return [row.get(col, 0.0) for col in feature_names]
