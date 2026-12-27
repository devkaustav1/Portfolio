import { mount } from './ledger.js';
import { theme } from './theme.js';
theme(); window.unhold = mount(document.getElementById('app'), { own: true });
