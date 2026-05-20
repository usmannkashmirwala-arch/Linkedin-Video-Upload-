import { BrowserRouter, Routes, Route } from 'react-router-dom';
import UploadPage from './pages/Upload';
import WatchPage from './pages/Watch';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/v/:slug" element={<WatchPage />} />
      </Routes>
    </BrowserRouter>
  );
}
