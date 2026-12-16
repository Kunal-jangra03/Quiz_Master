import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import uiReducer from '../features/ui/uiSlice';
import attemptReducer from '../features/attempts/attemptSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    attempt: attemptReducer,
  },
});

export default store;
