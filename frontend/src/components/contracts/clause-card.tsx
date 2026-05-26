"use client";

import { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, Check, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { RiskBadge } from "./risk-badge";
import { RiskHighlightText } from "./risk-highlight-text";
import { AnnotationDetail } from "./annotation-detail";
import { CLAUSE_CATEGORY_LABELS, RISK_COLORS } from "@/lib/constants";
import { parseClauseText, parseRiskNotes } from "@/lib/risk-markup";
import { authFetch } from "@/lib/api/client";
import { CommentThread } from "./comment-thread";
import type { ContractClause } from "@/types/domain";

interface ClauseCardProps {
  clause: ContractClause;
  contractId: string;
  workspaceId: string;
  isActive?: boolean;
  isHighlighted?: boolean;
  onClick?: () => void;
  onUpdate?: (clause: ContractClause) => void;
}

export function ClauseCard({ clause, contractId, workspaceId, isActive, isHighlighted, onClick, onUpdate }: ClauseCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [note, setNote] = useState(clause.userNote || "");
  const [savingNote, setSavingNote] = useState(false);

  const parsedText = useMemo(() => parseClauseText(clause.clauseText), [clause.clauseText]);
  const riskNotes = useMemo(() => parseRiskNotes(clause.explanation), [clause.explanation]);
  const primaryAnnotation = riskNotes.length > 0 ? riskNotes[0] : null;

  async function handleAccept() {
    setAccepting(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/contracts/${contractId}/clauses/${clause.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRiskAccepted: !clause.isRiskAccepted }),
      });
      if (res.ok) {
        const json = await res.json();
        onUpdate?.(json.data);
      }
    } finally {
      setAccepting(false);
    }
  }

  async function handleSaveNote() {
    setSavingNote(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/contracts/${contractId}/clauses/${clause.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userNote: note }),
      });
      if (res.ok) {
        const json = await res.json();
        onUpdate?.(json.data);
        setEditingNote(false);
      }
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-lg border bg-white p-4 transition-all cursor-pointer hover:shadow-sm border-l-[3px]",
        isActive && "ring-2 ring-primary/30 border-primary/50",
        !isActive && !isHighlighted && "border-l-gray-200",
        isHighlighted && "shadow-md",
        clause.isRiskAccepted && "border-green-200 bg-green-50/30",
      )}
      style={{
        borderLeftColor: RISK_COLORS[clause.riskLevel]?.dot,
      }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <RiskBadge level={clause.riskLevel} score={clause.riskScore} />
            <span className="text-xs text-gray-400">
              {CLAUSE_CATEGORY_LABELS[clause.category] || clause.category}
            </span>
            {clause.isRiskAccepted && (
              <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                <Check className="h-3 w-3" /> 已接受风险
              </span>
            )}
            {clause.userNote && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-700">
                <MessageSquare className="h-3 w-3" /> 有备注
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-700 line-clamp-2">
            {parsedText.segments.length > 0 ? (
              <RiskHighlightText segments={parsedText.segments} clauseRiskLevel={clause.riskLevel} />
            ) : (
              clause.clauseText
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
          className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100"
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-gray-100 pt-3">
          <AnnotationDetail clause={clause} annotation={primaryAnnotation} />
          {clause.suggestedLanguage && (
            <div>
              <p className="text-xs font-medium text-gray-500">建议替代条款</p>
              <p className="mt-1 rounded bg-green-50 p-3 text-sm text-green-900 font-mono">
                {clause.suggestedLanguage}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleAccept(); }}
              disabled={accepting}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                clause.isRiskAccepted
                  ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  : "bg-green-50 text-green-700 hover:bg-green-100",
              )}
            >
              <Check className="h-3.5 w-3.5" />
              {clause.isRiskAccepted ? "取消接受" : "接受风险"}
            </button>

            {!editingNote ? (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setEditingNote(true); }}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {clause.userNote ? "编辑备注" : "添加备注"}
              </button>
            ) : (
              <div className="flex-1 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="添加备注..."
                  className="flex-1 rounded-md border border-gray-200 px-2 py-1.5 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  disabled={savingNote}
                  className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  {savingNote ? "..." : "保存"}
                </button>
                <button
                  type="button"
                  onClick={() => { setEditingNote(false); setNote(clause.userNote || ""); }}
                  className="rounded-md px-2 py-1.5 text-xs text-gray-500 hover:bg-gray-100"
                >
                  取消
                </button>
              </div>
            )}
          </div>

          <CommentThread contractId={contractId} clauseId={clause.id} workspaceId={workspaceId} />
        </div>
      )}
    </div>
  );
}
