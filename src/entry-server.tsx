import './index.css';
import { renderToString } from 'react-dom/server';
import App from './App';
import { makeStore } from './store';
import { Provider } from 'react-redux';

export function render() {
    const store = makeStore();
    const html = renderToString(
        <Provider store={store}>
            <App />
        </Provider>
    );

    return { html, state: store.getState() };
}
