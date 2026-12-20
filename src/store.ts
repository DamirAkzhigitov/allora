import { configureStore, createSlice } from '@reduxjs/toolkit';
import { catalogApi } from './api/catalogApi.ts';

const appSlice = createSlice({
    name: 'App',
    initialState: { title: 'Allora' },
    reducers: {}
});

function configureAppStore(preloadedState?: object) {
    return configureStore({
        reducer: {
            app: appSlice.reducer,
            [catalogApi.reducerPath]: catalogApi.reducer
        },
        middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(catalogApi.middleware),
        preloadedState
    });
}

export type RootState = ReturnType<ReturnType<typeof configureAppStore>['getState']>;
export type AppDispatch = ReturnType<typeof configureAppStore>['dispatch'];

export function makeStore(preloadedState?: RootState) {
    return configureAppStore(preloadedState);
}
