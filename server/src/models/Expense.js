import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES } from '../config/constants.js';

const splitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    share: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const expenseSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'other' },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    splitAmong: { type: [splitSchema], default: [] },
    date: { type: Date, required: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

export const Expense = mongoose.model('Expense', expenseSchema);
