import { useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "./app-shell";
import { AccountLoading } from "./account-loading";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Slider } from "./ui/slider";
import { getMyAccount, updateMyProfile } from "@/lib/account.functions";
import { supabase } from "@/integrations/supabase/client";

type EditableRole = "driver" | "vendor";
type Preferences = { vehicleType: "car" | "motorcycle" | "other"; searchRadiusKm: number };

function readPreferences(value: unknown): Preferences {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return { vehicleType: "car", searchRadiusKm: 5 };
  const entry = value as Record<string, unknown>;
  const vehicleType =
    entry["vehicleType"] === "motorcycle" || entry["vehicleType"] === "other"
      ? entry["vehicleType"]
      : "car";
  const radius =
    typeof entry["searchRadiusKm"] === "number"
      ? Math.min(50, Math.max(1, Math.round(entry["searchRadiusKm"])))
      : 5;
  return { vehicleType, searchRadiusKm: radius };
}

export function ProfileEditor({ role }: { role: EditableRole }) {
  const loadAccount = useServerFn(getMyAccount);
  const saveProfile = useServerFn(updateMyProfile);
  const loadAccountRef = useRef(loadAccount);
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<Preferences>({
    vehicleType: "car",
    searchRadiusKm: 5,
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const account = await loadAccountRef.current();
        if (!active || !account.profile) return;
        setFullName(account.profile.full_name ?? "");
        setPhone(account.profile.phone ?? "");
        setCity(account.profile.city ?? "");
        setAvatarPath(account.profile.avatar_url);
        setPreferences(readPreferences(account.profile.preferences));
        if (account.profile.avatar_url) {
          const { data } = await supabase.storage
            .from("avatars")
            .createSignedUrl(account.profile.avatar_url, 3600);
          if (active) setAvatarPreview(data?.signedUrl ?? null);
        }
      } catch {
        toast.error("Your profile could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function uploadAvatar(file: File) {
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a JPG, PNG, or WebP image under 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const { data: userResult, error: userError } = await supabase.auth.getUser();
      if (userError || !userResult.user) throw new Error();
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${userResult.user.id}/profile-${Date.now()}.${extension}`;
      const { error } = await supabase.storage
        .from("avatars")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      if (avatarPath) await supabase.storage.from("avatars").remove([avatarPath]);
      const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
      setAvatarPath(path);
      setAvatarPreview(data?.signedUrl ?? URL.createObjectURL(file));
      toast.success("Photo ready. Save your profile to keep it.");
    } catch {
      toast.error("Your photo could not be uploaded.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function removeAvatar() {
    setUploading(true);
    try {
      if (avatarPath) {
        const { error } = await supabase.storage.from("avatars").remove([avatarPath]);
        if (error) throw error;
      }
      setAvatarPath(null);
      setAvatarPreview(null);
      await saveProfile({
        data: { fullName, phone: phone || null, city: city || null, avatarUrl: null, preferences },
      });
      toast.success("Profile photo removed.");
    } catch {
      toast.error("Your photo could not be removed.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        data: {
          fullName,
          phone: phone || null,
          city: city || null,
          avatarUrl: avatarPath,
          preferences,
        },
      });
      toast.success("Profile saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AccountLoading label="Loading your profile…" />;
  return (
    <AppShell
      role={role}
      eyebrow={role === "vendor" ? "Business account" : "Your account"}
      title="Profile"
      displayName={fullName}
      avatarUrl={avatarPreview}
    >
      <form onSubmit={submit} className="mx-auto max-w-3xl space-y-8">
        <section className="border border-border bg-card p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Profile photo</h2>
          <p className="mt-1 text-sm text-muted-foreground">JPG, PNG, or WebP. Maximum 5 MB.</p>
          <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Avatar className="size-24 border border-border">
              <AvatarImage src={avatarPreview ?? undefined} alt="Profile preview" />
              <AvatarFallback className="text-2xl font-semibold text-primary">
                {fullName.trim().charAt(0).toUpperCase() || "N"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-wrap gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadAvatar(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="animate-spin" /> : <Camera />}{" "}
                {avatarPath ? "Replace photo" : "Upload photo"}
              </Button>
              {avatarPath && (
                <Button type="button" variant="ghost" onClick={removeAvatar} disabled={uploading}>
                  <Trash2 /> Remove
                </Button>
              )}
            </div>
          </div>
        </section>
        <section className="border border-border bg-card p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Personal details</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="full-name">Full name</Label>
              <Input
                id="full-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                minLength={2}
                maxLength={120}
                className="mt-2 h-11"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                minLength={7}
                maxLength={24}
                className="mt-2 h-11"
              />
            </div>
            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                minLength={2}
                maxLength={100}
                className="mt-2 h-11"
              />
            </div>
          </div>
        </section>
        <section className="border border-border bg-card p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Parking preferences</h2>
          <div className="mt-6 grid gap-7 sm:grid-cols-2">
            <div>
              <Label>Primary vehicle</Label>
              <Select
                value={preferences.vehicleType}
                onValueChange={(value: Preferences["vehicleType"]) =>
                  setPreferences({ ...preferences, vehicleType: value })
                }
              >
                <SelectTrigger className="mt-2 h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="motorcycle">Motorcycle</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Preferred search radius: {preferences.searchRadiusKm} km</Label>
              <Slider
                className="mt-5"
                min={1}
                max={50}
                step={1}
                value={[preferences.searchRadiusKm]}
                onValueChange={([value]) =>
                  setPreferences({ ...preferences, searchRadiusKm: value ?? 5 })
                }
              />
            </div>
          </div>
        </section>
        <div className="flex justify-end">
          <Button size="lg" disabled={saving || uploading}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}{" "}
            {saving ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
