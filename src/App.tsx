import './App.css';
import './layout/SiteLayout.css';
import { Route, Routes } from 'react-router';
import { DocumentMeta } from './layout/DocumentMeta.tsx';
import { SiteFooter } from './layout/SiteFooter.tsx';
import { SiteHeader } from './layout/SiteHeader.tsx';
import { CategoryView } from './modules/CategoryPage/CategoryView.tsx';
import { ItemView } from './modules/ItemPage/ItemView.tsx';
import { AboutView } from './modules/Info/AboutView.tsx';
import { HowItWorksView } from './modules/Info/HowItWorksView.tsx';
import { PrivacyView } from './modules/Info/PrivacyView.tsx';
import { TermsView } from './modules/Info/TermsView.tsx';
import { MainView } from './modules/Home/MainView.tsx';
import { NotFoundView } from './modules/Home/NotFoundView.tsx';

function App() {
    return (
        <div className="site">
            <DocumentMeta />
            <SiteHeader />
            <div className="site-main">
                <Routes>
                    <Route path="/" element={<MainView />} />
                    <Route path="/about" element={<AboutView />} />
                    <Route path="/how-it-works" element={<HowItWorksView />} />
                    <Route path="/privacy" element={<PrivacyView />} />
                    <Route path="/terms" element={<TermsView />} />
                    <Route path="/categories/:categoryId" element={<CategoryView />} />
                    <Route path="/categories/:categoryId/items/:itemId" element={<ItemView />} />
                    <Route path="*" element={<NotFoundView />} />
                </Routes>
            </div>
            <SiteFooter />
        </div>
    );
}

export default App;
