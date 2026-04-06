import { BrowserRouter, Routes, Route } from 'react-router-dom';
import UploadPage from './pages/UploadPage.jsx';
import SharePage from './pages/SharePage.jsx';

export default function App() {
    return (
        <BrowserRouter>
            {/* Animated background orbs */}
            <div className="bg-orb bg-orb-1" />
            <div className="bg-orb bg-orb-2" />
            <div className="bg-orb bg-orb-3" />

            <div className="relative z-10 min-h-screen">
                <Routes>
                    <Route path="/" element={<UploadPage />} />
                    <Route path="/share/:uuid" element={<SharePage />} />
                </Routes>
            </div>
        </BrowserRouter>
    );
}
