import { useState } from 'react';
import photos from './kitPhotos.json';
import styles from './scene.module.css';

type Item = { id: string; name: string; purpose: string };
export default function KitWorkbench({ items, ms }: { items: Item[]; ms: boolean }) {
  const [selected, select] = useState(0);
  const [zoom, setZoom] = useState(1);
  const item = items[selected];
  const photo = photos[item.id as keyof typeof photos];
  return <div className={styles.bench}>
    <header className={styles.benchHeader}>
      <div><strong>{ms ? 'Meja persediaan' : 'Preparation workbench'}</strong>
      <p>{ms ? 'Pilih kelengkapan untuk melihatnya dengan lebih dekat.' : 'Select an item to take a closer look.'}</p></div>
      <div className={styles.tools}>
        <button type="button" disabled={zoom >= 1.5} aria-label={ms ? 'Zum masuk' : 'Zoom in'} onClick={() => setZoom(z => z + .25)}>+</button>
        <button type="button" disabled={zoom <= 1} aria-label={ms ? 'Zum keluar' : 'Zoom out'} onClick={() => setZoom(z => z - .25)}>−</button>
        <button type="button" aria-label={ms ? 'Tetapkan semula zum' : 'Reset zoom'} onClick={() => setZoom(1)}>↺</button>
      </div>
    </header>
    <div className={styles.mat}>
      {items.map((part, index) => <button type="button" key={part.id} aria-pressed={selected === index} onClick={() => {select(index);setZoom(1);}}>
        <img src={photos[part.id as keyof typeof photos].url} alt="" />
        <span>{part.name}</span>
      </button>)}
    </div>
    <div className={styles.inspector} aria-live="polite">
      <div className={styles.photoViewport}><img src={photo.url} alt={item.name} style={{ transform: `scale(${zoom})` }} /></div>
      <div><h3>{item.name}</h3><p>{item.purpose}</p><a href={photo.source} target="_blank" rel="noreferrer">{ms ? 'Sumber foto' : 'Photo source'} · {photo.credit}</a></div>
    </div>
  </div>;
}
