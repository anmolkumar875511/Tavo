import { asyncHandler } from '../utils/asyncHandler.js';
import { recordChange } from '../services/collabService.js';
import * as settlementService from '../services/settlementService.js';
import { EVENTS } from '../sockets/events.js';
import { settlementStateView, settlementView } from '../views/settlementView.js';

const notify = (req, action) =>
  recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.EXPENSE,
    entity: 'settlement',
    action,
  });

export const state = asyncHandler(async (req, res) => {
  res.json(settlementStateView(await settlementService.getSettlementState(req.trip)));
});

export const record = asyncHandler(async (req, res) => {
  const settlement = await settlementService.recordPayment(req.trip, req.user, req.body);
  await notify(req, 'created');
  res.status(201).json(settlementView(settlement));
});

export const undo = asyncHandler(async (req, res) => {
  await settlementService.undoPayment(req.resource);
  await notify(req, 'deleted');
  res.status(204).end();
});
