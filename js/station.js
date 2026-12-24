// Station d'atterrissage (agent 1)
import * as Stock from './stock.js?v=dc34a0a7';
export const STATION = { k: 'station',
  zero() { Stock.zero(); }, refresh() { Stock.refresh(); }, tic(J) { Stock.tic(J); }, pas(dt, J) { Stock.pas(dt, J); } };
