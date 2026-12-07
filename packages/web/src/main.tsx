import {createRoot} from 'react-dom/client';
import {App} from './App';
import './shell.css';
import './app.css';
import './quiet.css';
import {look} from './look';
if(look)document.documentElement.dataset.look=look;
createRoot(document.getElementById('root')!).render(<App/>);
