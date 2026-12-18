import './App.css';
import { Route, Routes } from 'react-router';
import { CategoryView } from './modules/Home/CategoryView.tsx';
import { ItemView } from './modules/Home/ItemView.tsx';
import { MainView } from './modules/Home/MainView.tsx';
import { NotFoundView } from './modules/Home/NotFoundView.tsx';

function App() {
    return (
        <Routes>
            <Route path="/" element={<MainView />} />
            <Route path="/categories/:categoryId" element={<CategoryView />} />
            <Route path="/categories/:categoryId/items/:itemId" element={<ItemView />} />
            <Route path="*" element={<NotFoundView />} />
        </Routes>
    );
}

export default App;
