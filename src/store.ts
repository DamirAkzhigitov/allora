import { configureStore } from '@reduxjs/toolkit';
import { catalogApi } from './api/catalogApi.ts';

function configureAppStore(preloadedState?: object) {
    return configureStore({
        reducer: {
            [catalogApi.reducerPath]: catalogApi.reducer
        },
        middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(catalogApi.middleware),
        preloadedState
    });
}

export type RootState = ReturnType<ReturnType<typeof configureAppStore>['getState']>;

export function makeStore(preloadedState?: RootState) {
    return configureAppStore(preloadedState);
}
