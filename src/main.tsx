import { render } from 'preact';
import { App } from './app/App';
import { registerMethods } from './methods';
import './styles.css';

registerMethods();
render(<App />, document.getElementById('app')!);
