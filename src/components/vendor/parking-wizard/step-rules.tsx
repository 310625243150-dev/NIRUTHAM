import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PRESET_RULES, type ParkingFormData } from "@/lib/parking.types";
import { Plus, Trash2, Edit2, Check, X, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepRules({ formData, updateFormData }: StepProps) {
  const [newRule, setNewRule] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editRuleText, setEditRuleText] = useState("");

  const handleAddRule = () => {
    const trimmed = newRule.trim();
    if (!trimmed) {
      toast.error("Please enter a rule description");
      return;
    }
    if (formData.rules.includes(trimmed)) {
      toast.warning("This rule has already been added");
      return;
    }

    updateFormData({ rules: [...formData.rules, trimmed] });
    setNewRule("");
    toast.success("Rule added");
  };

  const handleAddPreset = (rule: string) => {
    if (formData.rules.includes(rule)) {
      updateFormData({ rules: formData.rules.filter((r) => r !== rule) });
    } else {
      updateFormData({ rules: [...formData.rules, rule] });
    }
  };

  const handleRemoveRule = (index: number) => {
    updateFormData({ rules: formData.rules.filter((_, i) => i !== index) });
  };

  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditRuleText(formData.rules[index]);
  };

  const saveEditing = () => {
    if (editingIndex === null) return;
    const trimmed = editRuleText.trim();
    if (!trimmed) {
      toast.error("Rule text cannot be empty");
      return;
    }

    const updated = [...formData.rules];
    updated[editingIndex] = trimmed;
    updateFormData({ rules: updated });
    setEditingIndex(null);
    toast.success("Rule updated");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Parking Rules & Regulations
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Set clear guidelines and safety rules for drivers parking at your premises.
        </p>
      </div>

      {/* Preset Quick Add */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-primary" /> Suggested Rules (Click to toggle)
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRESET_RULES.map((rule) => {
            const isAdded = formData.rules.includes(rule);
            return (
              <button
                type="button"
                key={rule}
                onClick={() => handleAddPreset(rule)}
                className={`text-xs px-3 py-1.5 rounded-md border font-medium transition-all ${
                  isAdded
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card hover:bg-secondary border-border text-foreground"
                }`}
              >
                {isAdded ? "✓ " : "+ "}
                {rule}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Rule Input */}
      <Card className="p-4 border-border space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          + Add Custom Rule
        </h3>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. Visitors must register at main security desk before entry"
            value={newRule}
            maxLength={250}
            onChange={(e) => setNewRule(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddRule())}
          />
          <Button type="button" onClick={handleAddRule} className="shrink-0 gap-1">
            <Plus className="size-4" /> Add Rule
          </Button>
        </div>
      </Card>

      {/* Rules List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Active Rules ({formData.rules.length})
          </h3>
          {formData.rules.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => updateFormData({ rules: [] })}
              className="text-xs text-destructive hover:bg-destructive/10"
            >
              Clear All
            </Button>
          )}
        </div>

        {formData.rules.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center bg-card">
            <ShieldAlert className="size-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium text-foreground">No custom rules added yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select suggested rules from above or enter your own custom rules.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {formData.rules.map((rule, index) => {
              const isEditing = editingIndex === index;

              if (isEditing) {
                return (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-2 rounded-md border border-primary bg-primary/5"
                  >
                    <Input
                      value={editRuleText}
                      maxLength={250}
                      onChange={(e) => setEditRuleText(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7 text-success"
                      onClick={saveEditing}
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7 text-muted-foreground"
                      onClick={() => setEditingIndex(null)}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                );
              }

              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-md border border-border bg-card hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="grid size-5 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-muted-foreground shrink-0">
                      {index + 1}
                    </span>
                    <span className="text-sm text-foreground">{rule}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditing(index)}
                      className="p-1 text-muted-foreground hover:text-foreground rounded transition-colors"
                      title="Edit rule"
                    >
                      <Edit2 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(index)}
                      className="p-1 text-muted-foreground hover:text-destructive rounded transition-colors"
                      title="Delete rule"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
