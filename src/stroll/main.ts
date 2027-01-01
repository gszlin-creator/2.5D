import '../ui/style.css';
import '../ui/look/look.css';
import '../ui/look/fable.css';
import '../ui/book/book.css';
import * as THREE from 'three';
import { sound } from '../sound';
import { ready } from '../ui/kit';
import { ground } from './gloomreach';
import { visit } from './visit';

/* The city on a page of its own, with no game under it: for trying it out, and for pictures. */

document.getElementById('loading')!.className = 'city'; await ready; sound.open(); const { walk, say } = await visit();
if (import.meta.env.DEV) { Object.assign(walk, { ground }); Object.assign(window, { walk, THREE3: THREE, talkTo: say }); }
