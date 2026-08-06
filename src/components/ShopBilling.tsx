import { useState, useEffect } from 'react';
import { adminApi } from '../api/client';
import type { LedgerEntry, CreditAdjustment, AdjustmentType } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader } from './Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './Table';
import Badge from './Badge';
import Button from './Button';
import Input from './Input';
import Modal from './Modal';
import ErrorState from './ErrorState';
import Pagination from './Pagination';
import { Wallet, Plus, Minus, ArrowUpRight, ArrowDownRight, ShieldAlert } from 'lucide-react';

const LEDGER_PAGE_SIZE = 25;

/** Roles permitted to move money. Mirrors requireAdminWrite on the API. */
const CAN_ADJUST = ['SUPER_ADMIN', 'ADMIN'];

const ADJUSTMENT_TYPES: { value: AdjustmentType; label: string; hint: string }[] = [
  { value: 'GOODWILL', label: 'Goodwill', hint: 'Discretionary credit, e.g. an apology after an outage' },
  { value: 'REFUND', label: 'Refund', hint: 'Re-issue credits for a top-up that was paid but never landed' },
  { value: 'CORRECTION', label: 'Correction', hint: 'Fix an over- or under-credit' },
];

/** Credits are anchored 1:1 to SZL; trim trailing zeros but keep sub-unit costs visible. */
function formatCredits(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function adjustmentStatusVariant(status: CreditAdjustment['status']) {
  if (status === 'APPLIED') return 'success' as const;
  if (status === 'FAILED') return 'danger' as const;
  return 'warning' as const;
}

interface Props {
  shopId: string;
  shopName: string;
}

export default function ShopBilling({ shopId, shopName }: Props) {
  // UI-side gate only — the API enforces the same rule via requireAdminWrite.
  // Hiding the button is a courtesy, not the security boundary.
  const { user } = useAuth();
  const canAdjust = CAN_ADJUST.includes((user?.role || '').toUpperCase());

  const [balance, setBalance] = useState<{ available: number; currency: string } | null>(null);
  const [ledger, setLedger] = useState<{ transactions: LedgerEntry[]; total: number } | null>(null);
  const [adjustments, setAdjustments] = useState<CreditAdjustment[]>([]);
  // Two distinct failure channels, deliberately kept separate:
  //   loadError   — the admin API itself failed (network/auth)
  //   walletError — the admin API answered, but yebopay was unreachable
  // Neither is ever rendered as a zero balance.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  // Bumping this re-runs the fetch — how "Try again" and post-adjustment
  // refresh are expressed, so the fetch itself stays inside the effect (same
  // shape as ShopDetail's) and never sets state synchronously during render.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;

    const fetchBilling = async () => {
      const { data, error } = await adminApi.getShopBilling(shopId, {
        limit: LEDGER_PAGE_SIZE,
        offset: (page - 1) * LEDGER_PAGE_SIZE,
      });
      // A response that lands after the shop/page changed (or after unmount)
      // must not overwrite fresher state.
      if (cancelled) return;

      if (error || !data) {
        setLoadError(error || 'Failed to load billing');
      } else {
        setLoadError(null);
        setBalance(data.balance);
        setLedger(data.ledger);
        setAdjustments(data.adjustments);
        setWalletError(data.walletError);
      }
      setIsLoading(false);
    };

    fetchBilling();
    return () => {
      cancelled = true;
    };
  }, [shopId, page, reloadKey]);

  if (isLoading && !ledger && !loadError && !walletError) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-slate-800 rounded-xl animate-pulse" />
        <div className="h-64 bg-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <ErrorState message={loadError} onRetry={reload} />
      </Card>
    );
  }

  const totalPages = ledger ? Math.max(1, Math.ceil(ledger.total / LEDGER_PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      {/* Balance + actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Wallet className="w-5 h-5 text-slate-400" />
                Credit Balance
              </h2>
            </CardHeader>
            <CardContent>
              {walletError ? (
                // Loud, explicit. A yebopay outage must never look like "0 credits".
                <ErrorState
                  message={`Couldn't reach YeboPay, so this shop's balance is unknown: ${walletError}`}
                  onRetry={reload}
                />
              ) : (
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-bold text-white">
                    {formatCredits(balance?.available ?? 0)}
                  </span>
                  <span className="text-slate-400">
                    credits{balance?.currency ? ` · ${balance.currency}` : ''}
                  </span>
                </div>
              )}
              <p className="text-sm text-slate-500 mt-3">
                YeboMart is pay-as-you-go. The balance lives in the shop owner's YeboPay wallet —
                1 credit = 1 unit of local currency.
              </p>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold text-white">Billing Actions</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {canAdjust ? (
                <Button onClick={() => setModalOpen(true)} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Adjust Credits
                </Button>
              ) : (
                // Explain the absence rather than just hiding the control.
                <div className="flex items-start gap-3 p-3 bg-slate-700/40 border border-slate-600 rounded-lg">
                  <ShieldAlert className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-400">
                    Your role can view billing but not adjust credits. Ask an Admin or Super Admin.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Manual adjustments — yebomart's own audit trail */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">
            Manual Adjustments
            <span className="text-sm font-normal text-slate-400 ml-2">({adjustments.length})</span>
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {adjustments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustments.map((adj) => (
                  <TableRow key={adj.id}>
                    <TableCell className="whitespace-nowrap">{formatDateTime(adj.createdAt)}</TableCell>
                    <TableCell>
                      <span className={adj.amount >= 0 ? 'text-green-400' : 'text-red-400'}>
                        {adj.amount >= 0 ? '+' : '−'}
                        {formatCredits(Math.abs(adj.amount))}
                      </span>
                    </TableCell>
                    <TableCell>{adj.type}</TableCell>
                    <TableCell>
                      <span className="text-slate-300">{adj.reason}</span>
                      {adj.failureReason && (
                        <p className="text-xs text-red-400 mt-1">{adj.failureReason}</p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{adj.adminEmail}</TableCell>
                    <TableCell>
                      <Badge variant={adjustmentStatusVariant(adj.status)}>{adj.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center">
              <p className="text-slate-400">No manual adjustments for this shop</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Wallet ledger — every movement, from yebopay */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">
            Wallet Ledger
            {ledger && <span className="text-sm font-normal text-slate-400 ml-2">({ledger.total})</span>}
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {walletError ? (
            <ErrorState message={`Ledger unavailable: ${walletError}`} onRetry={reload} />
          ) : ledger && ledger.transactions.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Balance After</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledger.transactions.map((t) => {
                    const isCredit = t.type === 'CREDIT';
                    return (
                      <TableRow key={t.id}>
                        <TableCell className="whitespace-nowrap">{formatDateTime(t.created_at)}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isCredit ? 'text-green-400' : 'text-red-400'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4" />
                            )}
                            {isCredit ? '+' : '−'}
                            {formatCredits(t.amount)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-400">{t.ref_type}</span>
                        </TableCell>
                        <TableCell>{t.description || '—'}</TableCell>
                        <TableCell>{t.merchant_app || '—'}</TableCell>
                        <TableCell>{formatCredits(t.balance_after)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          ) : (
            <div className="p-8 text-center">
              <p className="text-slate-400">No wallet activity yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mounted only while open, so every open starts from the initial state —
          no reset effect needed, and a half-typed reason can't leak into the
          next adjustment. */}
      {modalOpen && (
        <AdjustCreditsModal
          onClose={() => setModalOpen(false)}
          shopId={shopId}
          shopName={shopName}
          currentBalance={balance?.available ?? null}
          onApplied={() => {
            setModalOpen(false);
            setPage(1);
            // Balance, ledger and audit trail all changed — refetch rather than
            // patching local state, so what's on screen is what the server has.
            reload();
          }}
        />
      )}
    </div>
  );
}

interface ModalProps {
  onClose: () => void;
  shopId: string;
  shopName: string;
  currentBalance: number | null;
  onApplied: () => void;
}

function AdjustCreditsModal({ onClose, shopId, shopName, currentBalance, onApplied }: ModalProps) {
  // Direction is chosen explicitly and the amount is always entered positive.
  // Asking an operator to type a signed number on a money form invites the one
  // typo that does the exact opposite of what they meant.
  const [direction, setDirection] = useState<'GRANT' | 'DEDUCT'>('GRANT');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<AdjustmentType>('GOODWILL');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedAmount = Number(amount);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const reasonValid = reason.trim().length >= 3;
  const signed = direction === 'GRANT' ? parsedAmount : -parsedAmount;

  const handleSubmit = async () => {
    if (!amountValid || !reasonValid) return;
    setIsSubmitting(true);
    setError(null);

    const { data, error: apiError } = await adminApi.adjustShopCredits(shopId, {
      amount: signed,
      type,
      reason: reason.trim(),
    });

    setIsSubmitting(false);
    if (apiError || !data) {
      // Show the server's message verbatim — "wallet holds only 12" or
      // "Missing required scope: wallet.write" are exactly what the operator
      // needs. Never report a failed adjustment as done.
      setError(apiError || 'Adjustment failed');
      return;
    }
    onApplied();
  };

  return (
    <Modal isOpen onClose={onClose} title="Adjust Credits">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDirection('GRANT')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
              direction === 'GRANT'
                ? 'bg-green-500/10 border-green-500 text-green-400'
                : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Plus className="w-4 h-4" />
            Grant credits
          </button>
          <button
            type="button"
            onClick={() => setDirection('DEDUCT')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
              direction === 'DEDUCT'
                ? 'bg-red-500/10 border-red-500 text-red-400'
                : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Minus className="w-4 h-4" />
            Deduct credits
          </button>
        </div>

        <Input
          label="Amount (credits)"
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="100"
          error={amount !== '' && !amountValid ? 'Enter a positive amount' : undefined}
        />

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-300">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as AdjustmentType)}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {ADJUSTMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            {ADJUSTMENT_TYPES.find((t) => t.value === type)?.hint}
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-slate-300">Reason</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="e.g. Re-issuing the 500-credit top-up from 3 Aug that was paid but never delivered"
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <p className="text-xs text-slate-500">
            Recorded permanently against your account — this is the audit trail.
          </p>
        </div>

        {/* Plain-language preview so the operator confirms the real effect. */}
        {amountValid && (
          <div className="p-3 bg-slate-700/40 border border-slate-600 rounded-lg text-sm text-slate-300">
            {direction === 'GRANT' ? 'Crediting ' : 'Deducting '}
            <span className="font-semibold text-white">{formatCredits(parsedAmount)} credits</span>
            {direction === 'GRANT' ? ' to ' : ' from '}
            <span className="font-semibold text-white">{shopName}</span>
            {currentBalance !== null && (
              <>
                {' '}— balance {formatCredits(currentBalance)} →{' '}
                <span className="font-semibold text-white">
                  {formatCredits(currentBalance + signed)}
                </span>
              </>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            variant={direction === 'GRANT' ? 'primary' : 'danger'}
            onClick={handleSubmit}
            isLoading={isSubmitting}
            disabled={!amountValid || !reasonValid}
            className="flex-1"
          >
            {direction === 'GRANT' ? 'Grant Credits' : 'Deduct Credits'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
