import { makeStore, type RootState } from './store.ts';
import { setupListeners } from '@reduxjs/toolkit/query';
import { hydrateRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router';
import App from './App.tsx';
import './index.css';

document.querySelectorAll('[data-vite-dev-css]').forEach((node) => node.remove());

declare global {
    interface Window {
        __PRELOADED_STATE__?: RootState;
    }
}

const store = makeStore(window.__PRELOADED_STATE__);

setupListeners(store.dispatch);

delete window.__PRELOADED_STATE__;

hydrateRoot(
    document.getElementById('root')!,
    <Provider store={store}>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </Provider>
);
