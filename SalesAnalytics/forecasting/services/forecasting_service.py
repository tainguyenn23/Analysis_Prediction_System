
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from dateutil.relativedelta import relativedelta

from forecasting.models import MLResult
from .data_preprocessor import DataPreprocessor


class ForecastingService:
    def __init__(self, file_id):
        self.file_id = file_id
        self.preprocessor = DataPreprocessor(file_id)
        self.scaler = None  # chỉ dùng cho Linear

    def run_forecast(self, algorithm='RANDOM_FOREST', target='revenue', horizon='30_days', filters=None):
        df, freq_type = self.preprocessor.get_aggregated_data(target, filters)

        if df.empty or len(df) < 10:
            return {"error": "Không đủ dữ liệu (cần ít nhất 10 điểm dữ liệu sau khi gộp nhóm)"}

        df_train, feature_cols = self.preprocessor.create_features(df, freq_type)

        if len(df_train) < 5:
            return {"error": "Không đủ dữ liệu sau feature engineering (cần ít nhất 5 điểm)"}

        if len(feature_cols) == 0:
            return {"error": "Không tạo được feature nào từ dữ liệu (Variance = 0)"}

        X = df_train[feature_cols].values
        y = df_train['y'].values.astype(float)

        is_linear = (algorithm == 'LINEAR_REGRESSION')

        use_log = is_linear and (target in ['revenue', 'total_revenue', 'profit'])

        if is_linear:
            self.scaler = StandardScaler()
            X_all = self.scaler.fit_transform(X)
        else:
            self.scaler = None
            X_all = X

        model = self._get_model_instance(algorithm)

        split_idx = int(len(X_all) * 0.8)
        metrics = {}

        if len(X_all) - split_idx >= 3:
            X_train = X_all[:split_idx]
            X_test = X_all[split_idx:]
            y_train = y[:split_idx]
            y_test = y[split_idx:]

            y_train_fit = np.log1p(y_train) if use_log else y_train

            model.fit(X_train, y_train_fit)

            y_pred_test = model.predict(X_test)
            if use_log:
                y_pred_test = np.expm1(y_pred_test)

            y_pred_test = np.maximum(0, y_pred_test)

            baseline_pred = np.roll(y_test, 1)
            baseline_pred[0] = y_train[-1]

            baseline_r2 = r2_score(y_test, baseline_pred)
            model_r2 = r2_score(y_test, y_pred_test)

            metrics = {
                'r2_score': round(float(model_r2), 4),
                'mae': round(float(mean_absolute_error(y_test, y_pred_test)), 2),
                'rmse': round(float(np.sqrt(mean_squared_error(y_test, y_pred_test))), 2),
                'baseline_r2': round(float(baseline_r2), 4),
                'improvement_over_baseline': round(float(model_r2 - baseline_r2), 4),
            }

            if metrics['r2_score'] < 0:
                metrics['warning'] = (
                    'Model kém hơn baseline naive (kỳ sau = kỳ trước). '
                    'Có thể dữ liệu nhiễu, quá ít điểm, hoặc nhiều gap/0.'
                )
        else:
            # Dữ liệu quá ít để chia test => metrics trên full (bias)
            y_fit_all = np.log1p(y) if use_log else y
            model.fit(X_all, y_fit_all)

            y_pred_full = model.predict(X_all)
            if use_log:
                y_pred_full = np.expm1(y_pred_full)
            y_pred_full = np.maximum(0, y_pred_full)

            metrics = {
                "note": "Dữ liệu quá ít để chia tập test, metrics tính trên toàn bộ dữ liệu (có thể bị bias).",
                "r2_score": round(float(r2_score(y, y_pred_full)), 4),
            }

        y_fit_all = np.log1p(y) if use_log else y
        model.fit(X_all, y_fit_all)

        future_predictions = self._predict_future(
            model=model,
            df_train=df_train,
            feature_cols=feature_cols,
            freq_type=freq_type,
            horizon=horizon,
            use_log=use_log
        )

        y_pred_all = model.predict(X_all)
        if use_log:
            y_pred_all = np.expm1(y_pred_all)
        y_pred_all = np.maximum(0, y_pred_all)

        history_data = []
        for i, (_, row) in enumerate(df_train.iterrows()):
            history_data.append({
                'date': row['ds'].strftime('%Y-%m-%d'),
                'actual': round(float(row['y']), 2),
                'predicted': round(float(y_pred_all[i]), 2)
            })

        feature_importance = {}
        try:
            if algorithm == 'RANDOM_FOREST' and hasattr(model, 'feature_importances_'):
                importances = model.feature_importances_
                feature_importance = dict(zip(feature_cols, [round(float(x), 4) for x in importances]))

            elif algorithm == 'LINEAR_REGRESSION' and hasattr(model, 'coef_'):
                # coef_ trên dữ liệu scale, target có thể log -> vẫn dùng để xếp hạng tương đối
                importances = np.abs(model.coef_)
                feature_importance = dict(zip(feature_cols, [round(float(x), 4) for x in importances]))

            feature_importance = dict(sorted(feature_importance.items(), key=lambda item: item[1], reverse=True))
        except Exception as e:
            print(f"Warning: Could not calculate feature importance: {e}")

        total_future_val = avg_future_val = min_future_val = max_future_val = 0.0
        if future_predictions:
            future_vals = [p['predicted'] for p in future_predictions]
            total_future_val = float(sum(future_vals))
            min_future_val = float(min(future_vals))
            max_future_val = float(max(future_vals))
            avg_future_val = float(total_future_val / len(future_vals)) if len(future_vals) > 0 else 0.0

        trend = 'stable'
        if future_predictions and len(future_predictions) > 1:
            first_pred = future_predictions[0]['predicted']
            last_pred = future_predictions[-1]['predicted']
            if last_pred > first_pred * 1.05:
                trend = 'increasing'
            elif last_pred < first_pred * 0.95:
                trend = 'decreasing'

        result_obj = MLResult.objects.create(
            file_id=self.file_id,
            ml_type=MLResult.MLType.FORECASTING,
            algorithm=algorithm,
            target_column=target,
            parameters={'horizon': horizon, 'filters': filters, 'freq': freq_type, 'use_log': use_log},
            metrics=metrics,
            feature_importance=feature_importance,
            results_data={
                'history': history_data,
                'future': future_predictions,
                'summary': {
                    'total_future_val': total_future_val,
                    'avg_future_val': avg_future_val,
                    'min_future_val': min_future_val,
                    'max_future_val': max_future_val
                },
                'insights': {
                    'trend': trend,
                    'data_points': int(len(df)),
                    'train_points': int(len(df_train)),
                    'feature_count': int(len(feature_cols)),
                    'freq_type': freq_type
                }
            }
        )

        return result_obj

    def _get_model_instance(self, algorithm):
        """Factory method tạo model"""
        if algorithm == 'LINEAR_REGRESSION':
            # Ridge không cần random_state
            return Ridge(alpha=1.0)

        if algorithm == 'RANDOM_FOREST':
            return RandomForestRegressor(
                n_estimators=200,
                max_depth=12,
                min_samples_leaf=2,
                max_features='sqrt',
                random_state=42,
                n_jobs=-1
            )

        raise ValueError(f"Algorithm {algorithm} not supported yet")

    def _predict_future(self, model, df_train, feature_cols, freq_type, horizon, use_log=False):
        """Recursive multi-step forecasting"""

        # steps theo horizon
        steps = 30
        if '7_days' in horizon:
            steps = 7
        elif '90_days' in horizon:
            steps = 90
        elif '30_days' in horizon:
            steps = 30

        if freq_type == 'weekly':
            steps = max(1, steps // 7)
        elif freq_type == 'monthly':
            steps = max(1, steps // 30)

        future_data = []
        history_values = df_train['y'].tolist()
        current_date = df_train['ds'].iloc[-1]

        for _ in range(steps):
            if freq_type == 'daily':
                current_date += relativedelta(days=1)
            elif freq_type == 'weekly':
                current_date += relativedelta(weeks=1)
            else:
                current_date += relativedelta(months=1)

            next_feat = self.preprocessor.prepare_next_step_features(
                current_date, history_values, feature_cols, freq_type
            )

            if self.scaler is not None:
                next_feat_used = self.scaler.transform([next_feat])
            else:
                next_feat_used = [next_feat]

            # predict
            pred = float(model.predict(next_feat_used)[0])
            if use_log:
                pred = float(np.expm1(pred))

            pred = max(0.0, pred)

            future_data.append({
                'date': current_date.strftime('%Y-%m-%d'),
                'predicted': round(pred, 2)
            })

            history_values.append(pred)

        return future_data
