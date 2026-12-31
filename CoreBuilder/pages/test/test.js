// The Test page. It does nothing: it is here so that it can be seen when a Builder has been brought up to date.
import { h } from '../../app/helpers.js';

export function test(fb) { fb.own.test = () => [h('section', { class: 'panel1' }, h('h2', {}, 'Test panel'))]; }
