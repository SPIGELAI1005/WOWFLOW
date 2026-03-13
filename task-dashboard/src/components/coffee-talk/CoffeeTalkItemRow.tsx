"use client";

import { useState, useRef, useEffect } from "react";
import type { CoffeeTalkItem, CoffeeTalkTodoItem } from "@/lib/coffeeTalkTypes";
import { WOWFLOW_BRAND } from "@/lib/brand";

interface CoffeeTalkItemRowProps {
  item: CoffeeTalkItem | CoffeeTalkTodoItem;
  onUpdate: (id: string, updates: Partial<CoffeeTalkItem>) => void;
  onDelete: (id: string) => void;
  onTaskClick?: (taskId: string) => void;
  showCreator?: boolean;
}

export function CoffeeTalkItemRow({
  item,
  onUpdate,
  onDelete,
  onTaskClick,
  showCreator = true,
}: CoffeeTalkItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(item.text);
  const inputRef = useRef<HTMLInputElement>(null);

  const isTodoItem = "taskId" in item;
  const hasLinkedTask = isTodoItem && item.taskId;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  function handleSave() {
    const trimmed = editText.trim();
    if (trimmed && trimmed !== item.text) {
      onUpdate(item.id, { text: trimmed });
    }
    setIsEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setEditText(item.text);
      setIsEditing(false);
    }
  }

  function handleTaskLinkClick() {
    if (hasLinkedTask && onTaskClick) {
      onTaskClick(item.taskId!);
    }
  }

  return (
    <div className="ctItemRow" data-creator={item.createdBy}>
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          className="ctItemInput"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <div className="ctItemContent">
          <span
            className={`ctItemText ${hasLinkedTask ? "ctItemText--linked" : ""}`}
            onClick={hasLinkedTask ? handleTaskLinkClick : () => setIsEditing(true)}
            title={hasLinkedTask ? "Click to view task" : "Click to edit"}
          >
            {item.text}
          </span>
          {showCreator && item.createdBy !== "user" && (
            <span className="ctItemBadge ctItemBadge--openclaw" title={`Suggested by ${WOWFLOW_BRAND.assistantName}`}>
              {WOWFLOW_BRAND.assistantName}
            </span>
          )}
          {showCreator && item.createdBy === "user" && (
            <span className="ctItemBadge ctItemBadge--user" title="Added by you">
              You
            </span>
          )}
          {hasLinkedTask && (
            <span className="ctItemBadge ctItemBadge--task" title="Linked to task">
              Task
            </span>
          )}
        </div>
      )}

      <div className="ctItemActions">
        {!isEditing && (
          <>
            <button
              type="button"
              className="ctItemBtn"
              onClick={() => setIsEditing(true)}
              aria-label="Edit item"
              title="Edit"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button
              type="button"
              className="ctItemBtn ctItemBtn--delete"
              onClick={() => onDelete(item.id)}
              aria-label="Delete item"
              title="Delete"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
