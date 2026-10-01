import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  VEHICLE_TYPES,
  SLOT_TYPES,
  type ParkingFormData,
  type ParkingSlotItem,
  type SlotType,
  type VehicleType,
} from "@/lib/parking.types";
import {
  Plus,
  Sparkles,
  Trash2,
  Edit2,
  Check,
  X,
  Car,
  Bike,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

interface StepProps {
  formData: ParkingFormData;
  updateFormData: (data: Partial<ParkingFormData>) => void;
  errors?: Record<string, string>;
}

export function StepSlots({ formData, updateFormData, errors }: StepProps) {
  // Generator State
  const [genPrefix, setGenPrefix] = useState("A");
  const [genCount, setGenCount] = useState<number>(5);
  const [genVehicleType, setGenVehicleType] = useState<VehicleType>("car");
  const [genSlotType, setGenSlotType] = useState<SlotType>("standard");
  const [isGenerating, setIsGenerating] = useState(false);

  // Single Add Slot State
  const [newSlotNumber, setNewSlotNumber] = useState("");
  const [newVehicleType, setNewVehicleType] = useState<VehicleType>("car");
  const [newSlotType, setNewSlotType] = useState<SlotType>("standard");

  // Inline Editing State
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editSlotNumber, setEditSlotNumber] = useState("");
  const [editVehicleType, setEditVehicleType] = useState<VehicleType>("car");
  const [editSlotType, setEditSlotType] = useState<SlotType>("standard");

  // Auto Generate slots handler
  const handleAutoGenerate = () => {
    if (!genPrefix.trim()) {
      toast.error("Please provide a slot prefix (e.g., A, B, P)");
      return;
    }
    if (genCount <= 0 || genCount > 200) {
      toast.error("Count must be between 1 and 200");
      return;
    }

    const currentSlots = [...formData.slots];
    const existingNumbers = new Set(currentSlots.map((s) => s.slot_number.toUpperCase()));
    const generated: ParkingSlotItem[] = [];
    const prefix = genPrefix.trim().toUpperCase();

    for (let i = 1; i <= genCount; i++) {
      const numFormatted = i < 10 ? `0${i}` : `${i}`;
      const slotNum = `${prefix}${numFormatted}`;

      if (!existingNumbers.has(slotNum)) {
        generated.push({
          slot_number: slotNum,
          vehicle_type: genVehicleType,
          slot_type: genSlotType,
          status: "available",
        });
        existingNumbers.add(slotNum);
      }
    }

    if (generated.length === 0) {
      toast.warning("All generated slot numbers already exist.");
      return;
    }

    updateFormData({ slots: [...currentSlots, ...generated] });
    toast.success(`Generated ${generated.length} slots successfully!`);
    setIsGenerating(false);
  };

  // Add single slot handler
  const handleAddSlot = () => {
    const trimmed = newSlotNumber.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Please enter a slot number/code");
      return;
    }

    const exists = formData.slots.some((s) => s.slot_number.toUpperCase() === trimmed);
    if (exists) {
      toast.error(`Slot "${trimmed}" already exists in this parking space.`);
      return;
    }

    const newSlot: ParkingSlotItem = {
      slot_number: trimmed,
      vehicle_type: newVehicleType,
      slot_type: newSlotType,
      status: "available",
    };

    updateFormData({ slots: [...formData.slots, newSlot] });
    setNewSlotNumber("");
    toast.success(`Slot ${trimmed} added`);
  };

  // Remove slot handler
  const handleRemoveSlot = (index: number) => {
    const updated = formData.slots.filter((_, i) => i !== index);
    updateFormData({ slots: updated });
  };

  // Start edit
  const startEditing = (index: number) => {
    const slot = formData.slots[index];
    setEditingIndex(index);
    setEditSlotNumber(slot.slot_number);
    setEditVehicleType(slot.vehicle_type);
    setEditSlotType(slot.slot_type);
  };

  // Save edit
  const saveEditing = () => {
    if (editingIndex === null) return;
    const trimmed = editSlotNumber.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Slot number cannot be empty");
      return;
    }

    // Check duplicate excluding self
    const duplicate = formData.slots.some(
      (s, i) => i !== editingIndex && s.slot_number.toUpperCase() === trimmed,
    );
    if (duplicate) {
      toast.error(`Slot "${trimmed}" already exists.`);
      return;
    }

    const updated = [...formData.slots];
    updated[editingIndex] = {
      ...updated[editingIndex],
      slot_number: trimmed,
      vehicle_type: editVehicleType,
      slot_type: editSlotType,
    };

    updateFormData({ slots: updated });
    setEditingIndex(null);
    toast.success("Slot updated");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Parking Slots</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Configure each individual slot or automatically generate a batch of slots.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsGenerating(!isGenerating)}
            className="gap-1.5"
          >
            <Sparkles className="size-4 text-primary" />
            {isGenerating ? "Hide Generator" : "Generate Slots Automatically"}
          </Button>
        </div>
      </div>

      {/* Auto Generator Panel */}
      {isGenerating && (
        <Card className="p-4 border-primary/30 bg-primary/5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Sparkles className="size-4 text-primary" /> Batch Slot Generator
            </h3>
            <span className="text-xs text-muted-foreground">
              e.g. Prefix "A" + Count 10 → A01 to A10
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Prefix</Label>
              <Input
                value={genPrefix}
                maxLength={4}
                onChange={(e) => setGenPrefix(e.target.value)}
                placeholder="A"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Number of Slots</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={genCount}
                onChange={(e) => setGenCount(parseInt(e.target.value) || 1)}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Vehicle Type</Label>
              <Select
                value={genVehicleType}
                onValueChange={(v) => setGenVehicleType(v as VehicleType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VEHICLE_TYPES.map((v) => (
                    <SelectItem key={v.value} value={v.value}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Slot Type</Label>
              <Select value={genSlotType} onValueChange={(v) => setGenSlotType(v as SlotType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SLOT_TYPES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsGenerating(false)}>
              Cancel
            </Button>
            <Button type="button" size="sm" onClick={handleAutoGenerate}>
              Generate {genCount} Slots
            </Button>
          </div>
        </Card>
      )}

      {/* Manual Slot Input Row */}
      <Card className="p-4 border-border space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          + Add Single Slot
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="space-y-1">
            <Label htmlFor="new-slot-num" className="text-xs">
              Slot Number
            </Label>
            <Input
              id="new-slot-num"
              placeholder="e.g. B-01"
              value={newSlotNumber}
              maxLength={15}
              onChange={(e) => setNewSlotNumber(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSlot())}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Vehicle Type</Label>
            <Select
              value={newVehicleType}
              onValueChange={(v) => setNewVehicleType(v as VehicleType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VEHICLE_TYPES.map((v) => (
                  <SelectItem key={v.value} value={v.value}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Slot Type</Label>
            <Select value={newSlotType} onValueChange={(v) => setNewSlotType(v as SlotType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SLOT_TYPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Button type="button" onClick={handleAddSlot} className="w-full gap-1">
              <Plus className="size-4" /> Add Slot
            </Button>
          </div>
        </div>
      </Card>

      {/* Slot Summary & List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Configured Slots ({formData.slots.length})
          </h3>
          {formData.slots.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => updateFormData({ slots: [] })}
              className="text-xs text-destructive hover:bg-destructive/10"
            >
              Clear All Slots
            </Button>
          )}
        </div>

        {errors?.slots && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="size-3 shrink-0" /> {errors.slots}
          </p>
        )}

        {formData.slots.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center bg-card">
            <Car className="size-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium text-foreground">No parking slots added yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Use "Generate Slots Automatically" above or add individual slots manually.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-96 overflow-y-auto pr-1">
            {formData.slots.map((slot, index) => {
              const isEditing = editingIndex === index;

              if (isEditing) {
                return (
                  <Card
                    key={index}
                    className="p-3 border-primary bg-primary/5 space-y-2 col-span-1 sm:col-span-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">Editing Slot</span>
                      <div className="flex items-center gap-1">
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
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        value={editSlotNumber}
                        onChange={(e) => setEditSlotNumber(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Select
                        value={editVehicleType}
                        onValueChange={(v) => setEditVehicleType(v as VehicleType)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VEHICLE_TYPES.map((v) => (
                            <SelectItem key={v.value} value={v.value} className="text-xs">
                              {v.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={editSlotType}
                        onValueChange={(v) => setEditSlotType(v as SlotType)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SLOT_TYPES.map((s) => (
                            <SelectItem key={s.value} value={s.value} className="text-xs">
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </Card>
                );
              }

              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:border-primary/40 transition-colors"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-sm text-foreground truncate">
                      {slot.slot_number}
                    </span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">
                        {slot.vehicle_type}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0 capitalize text-muted-foreground"
                      >
                        {slot.slot_type.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 ml-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditing(index)}
                      className="p-1 text-muted-foreground hover:text-foreground rounded transition-colors"
                      title="Edit slot"
                    >
                      <Edit2 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(index)}
                      className="p-1 text-muted-foreground hover:text-destructive rounded transition-colors"
                      title="Remove slot"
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
