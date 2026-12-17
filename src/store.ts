import { configureStore, createSlice } from '@reduxjs/toolkit';

const appSlice = createSlice({
    name: 'App',
    initialState: { title: 'Allora' },
    reducers: {}
});

export function makeStore(preloadedState?: { app: { title: string } }) {
    return configureStore({
        reducer: { app: appSlice.reducer },
        preloadedState
    });
}

export type RootState = ReturnType<ReturnType<typeof makeStore>['getState']>;
