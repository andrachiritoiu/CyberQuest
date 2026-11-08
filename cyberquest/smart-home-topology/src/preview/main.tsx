import React from 'react';
import ReactDOM from 'react-dom/client';
import { SmartHomeTopology } from '../SmartHomeTopology';
import { createDemoScan } from '../data/DemoDataProvider';
import '../styles.css';
import './preview.css';
const scan=createDemoScan();
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><div className="sht-preview-banner">ISOLATED PREVIEW · localhost:5176 · Existing CyberQuest frontend remains unchanged on localhost:5174</div><SmartHomeTopology scan={scan}/></React.StrictMode>);
