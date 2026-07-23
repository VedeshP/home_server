/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';

import { MainLayout } from './components/MainLayout';
import { Library } from './pages/Library';
import { AddMovie } from './pages/AddMovie';
import { AddSeries } from './pages/AddSeries';
import { EpisodeMapper } from './pages/EpisodeMapper';
import { ManualIngest } from './pages/ManualIngest';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" theme="dark" />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Library />} />
          <Route path="/add-movie" element={<AddMovie />} />
          <Route path="/add-series" element={<AddSeries />} />
          <Route path="/manual-ingest" element={<ManualIngest />} />
          <Route path="/series/:media_id/map-episodes" element={<EpisodeMapper />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
