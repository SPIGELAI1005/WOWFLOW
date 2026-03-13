"use client";

import { useState, useRef, useCallback } from "react";
import { CoffeeTalkItemRow } from "./CoffeeTalkItemRow";
import type {
  CoffeeTalkItem,
  CoffeeTalkSectionConfig,
  CoffeeTalkSectionKey,
} from "@/lib/coffeeTalkTypes";
import { createCoffeeTalkItem } from "@/lib/coffeeTalkStore";
import {
  generateCoffeeTalkSuggestions,
  suggestionToItem,
  type CoffeeTalkSuggestionContext,
} from "@/lib/coffeeTalkAI";
import type { Task } from "@/lib/types";
import { WOWFLOW_BRAND } from "@/lib/brand";

interface CoffeeTalkSectionProps {
  config: CoffeeTalkSectionConfig;
  items: CoffeeTalkItem[];
  tasks: Task[];
  projects: string[];
  todayDate: string;
  onAddItem: (section: CoffeeTalkSectionKey, item: CoffeeTalkItem) => void;
  onUpdateItem: (section: CoffeeTalkSectionKey, id: string, updates: Partial<CoffeeTalkItem>) => void;
  onDeleteItem: (section: CoffeeTalkSectionKey, id: string) => void;
  onTaskClick?: (taskId: string) => void;
}

export function CoffeeTalkSection({
  config,
  items,
  tasks,
  projects,
  todayDate,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onTaskClick,
}: CoffeeTalkSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newItemText, setNewItemText] = useState("");
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<CoffeeTalkItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAddClick = useCallback(() => {
    setIsAdding(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleAddSubmit = useCallback(() => {
    const trimmed = newItemText.trim();
    if (trimmed) {
      const item = createCoffeeTalkItem(trimmed, "user");
      onAddItem(config.key, item);
      setNewItemText("");
    }
    setIsAdding(false);
  }, [newItemText, config.key, onAddItem]);

  const handleAddKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleAddSubmit();
      } else if (e.key === "Escape") {
        setNewItemText("");
        setIsAdding(false);
      }
    },
    [handleAddSubmit]
  );

  const handleAskWowflow = useCallback(async () => {
    setIsLoadingSuggestions(true);
    setShowSuggestions(true);
    setSuggestions([]);

    const context: CoffeeTalkSuggestionContext = {
      section: config.key,
      currentItems: items,
      tasks,
      projects,
      todayDate,
    };

    try {
      const result = await generateCoffeeTalkSuggestions(context);
      setSuggestions(result.map(suggestionToItem));
    } catch {
      setSuggestions([]);
    } finally {
      setIsLoadingSuggestions(false);
    }
  }, [config.key, items, tasks, projects, todayDate]);

  const handleAcceptSuggestion = useCallback(
    (suggestion: CoffeeTalkItem) => {
      onAddItem(config.key, suggestion);
      setSuggestions((prev) => prev.filter((s) => s.id !== suggestion.id));
    },
    [config.key, onAddItem]
  );

  const handleCloseSuggestions = useCallback(() => {
    setShowSuggestions(false);
    setSuggestions([]);
  }, []);

  return (
    <section className="ctSection">
      <header className="ctSectionHeader">
        <div className="ctSectionTitleRow">
          <span className="ctSectionIcon" aria-hidden>
            {config.icon}
          </span>
          <h2 className="ctSectionTitle">{config.title}</h2>
          <span className="ctSectionCount">{items.length}</span>
        </div>
        <p className="ctSectionDescription">{config.description}</p>
      </header>

      <div className="ctSectionContent">
        {items.length === 0 && !isAdding && (
          <p className="ctSectionEmpty">No items yet. Add one below.</p>
        )}

        <div className="ctItemList">
          {items.map((item) => (
            <CoffeeTalkItemRow
              key={item.id}
              item={item}
              onUpdate={(id, updates) => onUpdateItem(config.key, id, updates)}
              onDelete={(id) => onDeleteItem(config.key, id)}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>

        {isAdding && (
          <div className="ctAddItemForm">
            <input
              ref={inputRef}
              type="text"
              className="ctAddItemInput"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onBlur={handleAddSubmit}
              onKeyDown={handleAddKeyDown}
              placeholder="Type and press Enter…"
            />
          </div>
        )}

        {showSuggestions && (
          <div className="ctSuggestionsPanel">
            <div className="ctSuggestionsPanelHeader">
              <span className="ctSuggestionsPanelTitle">{WOWFLOW_BRAND.assistantName} Suggestions</span>
              <button
                type="button"
                className="ctSuggestionsPanelClose"
                onClick={handleCloseSuggestions}
                aria-label="Close suggestions"
              >
                ✕
              </button>
            </div>
            {isLoadingSuggestions ? (
              <p className="ctSuggestionsLoading">Thinking…</p>
            ) : suggestions.length > 0 ? (
              <div className="ctSuggestionsList">
                {suggestions.map((s) => (
                  <div key={s.id} className="ctSuggestionItem">
                    <span className="ctSuggestionText">{s.text}</span>
                    <button
                      type="button"
                      className="ctSuggestionAccept"
                      onClick={() => handleAcceptSuggestion(s)}
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="ctSuggestionsEmpty">No suggestions available.</p>
            )}
          </div>
        )}
      </div>

      <footer className="ctSectionFooter">
        <button
          type="button"
          className="ctAddBtn"
          onClick={handleAddClick}
          disabled={isAdding}
        >
          + Add item
        </button>
        <button
          type="button"
          className="ctAskBtn"
          onClick={handleAskWowflow}
          disabled={isLoadingSuggestions}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          Ask {WOWFLOW_BRAND.assistantName}
        </button>
      </footer>
    </section>
  );
}
