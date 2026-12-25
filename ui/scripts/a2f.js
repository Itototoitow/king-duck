'use strict';
let recoveryMode = false;
const factorName = (nom) => nom || 'Application d’authentification';
const rescueFormat = (v) => (v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).match(/.{1,4}/g) || []).join('-');
