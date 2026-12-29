"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { checkAddress, confirmTypedAddress, startHomeBooking, type HomeBookingState } from "@/app/book/home/actions";
import { DEPOSIT_COPY } from "@/lib/booking-paths";
import { initialPick, togglePick } from "@/lib/booking-pick";
import { answerErrors, blankBooking, covers, hasVideo, HEARD_OPTIONS, money, orderLines, PACKAGE_NAMES, pickOption, readBooking, suggestFor, switchToSingles, totalCents, travelNote,
  type BookingAnswers, type BookingPrices, type Suggestion } from "@/lib/booking-rules";
import { tierFor, type SingleService } from "@/lib/size-tiers";
import { track } from "@/lib/track";
import { travelEstimate } from "@/lib/travel";
import { guessAddress, typedDisplay, type TypedAddress } from "@/lib/typed-address";

const STORAGE_KEY = "ab-booking-v1";
const inputClass = "min-h-11 w-full min-w-0 rounded border border-white/15 bg-card px-3 py-2 text-base text-fg placeholder:text-fg-secondary focus:border-crimson focus:outline-none";
const linkClass = "inline-flex min-h-11 items-center text-left text-sm text-fg-strong underline decoration-white/30 underline-offset-4 hover:decoration-crimson";
const buttonClass = "min-h-11 rounded border border-white/20 px-3 py-2 text-sm text-fg focus-visible:outline-crimson";
const initialAction: HomeBookingState = {};
const packageArt = [
  { src: "/images/services/photos/modern-exterior.jpg", line: "Photos, drone photos and a floor plan" },
  { src: "/images/services/photos/estate-exterior.jpg", line: "Recommended. Adds the 3D tour and a reel" },
  { src: "/videos/film-modern-villa-pool.jpg", line: "The full campaign, with film and staging" },
];

function revealField(field: HTMLElement | null, focus = field) {
  field?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  focus?.focus({ preventScroll: true });
}

function Samples({ service }: { service: SingleService }) {
  return <div className="min-w-0 pb-3">
    <p className="text-sm text-fg-secondary">{service.blurb}</p>
    {service.samples?.length ? <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3">
      {service.samples.map((sample) => <div key={sample.src} className={`min-w-0 shrink-0 snap-start ${sample.vertical ? "w-[55%] md:w-full md:max-w-[220px]" : "w-[80%] md:w-auto"}`}>
        {sample.kind === "image" ? <div className={`relative aspect-[3/2] overflow-hidden rounded ${sample.contain ? "bg-white" : ""}`}>
          <Image src={sample.src} alt={sample.alt} fill sizes="(max-width: 767px) 80vw, 220px" className={sample.contain ? "object-contain" : "object-cover"} />
        </div> : <video src={sample.src} poster={sample.poster} aria-label={sample.alt} controls muted playsInline preload="none"
          onPointerEnter={(e) => {
            if (e.pointerType !== "touch" && window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
              e.currentTarget.muted = true;
              void e.currentTarget.play().catch(() => {});
            }
          }}
          onPointerLeave={(e) => { if (e.pointerType !== "touch") e.currentTarget.pause(); }}
          className={`w-full rounded object-cover ${sample.vertical ? "aspect-[9/16]" : "aspect-video"}`} />}
      </div>)}
    </div> : null}
  </div>;
}

function Offer({ suggestion, onAdd }: { suggestion: Suggestion | null; onAdd: () => void }) {
  if (!suggestion) return null;
  return <aside className="rounded border border-crimson/30 bg-crimson/5 px-3 py-2">
    <h3 className="text-sm font-medium text-fg">{suggestion.title}</h3>
    <p className="mt-1 text-xs leading-relaxed text-fg-secondary">{suggestion.body}</p>
    <button type="button" className={linkClass} onClick={onAdd}>{suggestion.button}</button>
  </aside>;
}

function TravelLine({ answers }: { answers: BookingAnswers }) {
  if (answers.confirmed) return <div className="mt-2 space-y-1 text-xs leading-relaxed text-fg-secondary">
    <p>Using: {typedDisplay(answers.confirmed)}</p>
    <p>Travel: we&apos;ll confirm it for this address.</p>
  </div>;
  if (!answers.matched || !answers.addressChecked) return null;
  return <div className="mt-2 space-y-1 text-xs leading-relaxed text-fg-secondary">
    <p>We found: {answers.matched.display}</p>
    <p>{answers.matched.feeCents === 0 ? "Travel: free for this address." : `Travel fee for this address: about ${money(answers.matched.feeCents)}. It is added when you pick a time.`}</p>
    {answers.matched.miles >= 111 ? <p>This may be outside our service area. Call <a className="inline-flex min-h-11 items-center underline" href="tel:+15015022925">(501) 502-2925</a> before you book.</p> : null}
  </div>;
}

export function BookingSteps({ prices, initialPackage }: { prices: BookingPrices; initialPackage?: string }) {
  const [answers, setAnswers] = useState(() => blankBooking(initialPick(prices.packages, initialPackage)));
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  const [addressPanel, setAddressPanel] = useState<"none" | "down" | null>(null);
  const [typedValues, setTypedValues] = useState<TypedAddress>(() => guessAddress(""));
  const [typedError, setTypedError] = useState<"invalid" | "zip" | "unavailable" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [otherAddons, setOtherAddons] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [showGate, setShowGate] = useState(false);
  const [samples, setSamples] = useState<Record<string, boolean>>({});
  const [actionState, formAction, pending] = useActionState(startHomeBooking, initialAction);
  const [showActionError, setShowActionError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const orderButton = useRef<HTMLButtonElement>(null);
  const typedPanel = useRef<HTMLDivElement>(null);
  const useTypedButton = useRef<HTMLButtonElement>(null);
  const focusPanel = useRef(false);
  const actionError = useRef<HTMLDivElement>(null);
  const seenSuggestions = useRef(new Set<string>());
  const viewedStep = useRef<number | null>(null);
  const busy = pending || checking;
  const sized = Number.isInteger(answers.sqft) && answers.sqft >= 500 && answers.sqft <= 10000;
  const lines = orderLines(answers, prices);
  const total = totalCents(answers, prices);
  const travel = travelNote(answers, total);
  const validPick = sized && (answers.packageName
    ? Boolean(tierFor(prices.packages.find((p) => p.name === answers.packageName)?.tiers, answers.sqft))
    : answers.picks.length > 0 && answers.picks.every((pick) => pickOption(pick, answers.sqft, prices)));
  const suggestion = suggestFor(answers, prices);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      const restored = readBooking(saved && { music: "", heard: "", referral: "", ...saved, accessDetail: "", gateCode: "" });
      if (restored) {
        const match = saved?.matched;
        const address = match?.address;
        if (!restored.confirmed && saved.addressChecked === true && typeof match?.display === "string" && address &&
            ["street_number", "street_name", "city", "state_or_province", "postal_code"].every((key) => typeof address[key] === "string") &&
            Number.isFinite(address.latitude) && Number.isFinite(address.longitude) && address.country === "US") {
          restored.addressChecked = true;
          restored.matched = { address, display: match.display, ...travelEstimate(address) };
        }
        const requested = initialPick(prices.packages, initialPackage);
        if (requested && (saved.initialPackage ?? "") !== (initialPackage ?? "")) {
          restored.packageName = requested;
          restored.picks = [];
          restored.mode = "packages";
          restored.step = 1;
          if (covers(requested, "video")) restored.video = false;
        }
        restored.picks = restored.picks.filter((pick) => pickOption(pick, restored.sqft, prices));
        if (restored.packageName && !tierFor(prices.packages.find((pkg) => pkg.name === restored.packageName)?.tiers, restored.sqft)) restored.packageName = "";
        for (const key of ["video", "twilight", "rush"] as const) {
          if (!prices.addons[key]) restored[key] = false;
        }
        if (!prices.addons.staging) restored.rooms = 0;
        if (restored.mode === "singles") Object.assign(restored, switchToSingles(restored, prices));
        if ((restored.step > 1 && !restored.packageName && !restored.picks.length) || restored.sqft < 500 || restored.sqft > 10000) restored.step = 1;
        setAnswers(restored);
        setShowNote(Boolean(restored.note));
        setOtherAddons(restored.twilight || restored.rush);
      }
    } catch {
      // Private browsing and expired storage must leave a usable form.
    }
    setReady(true);
  }, [initialPackage, prices]);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...answers, accessDetail: undefined, gateCode: undefined, initialPackage: initialPackage ?? "" })); } catch { /* Storage is optional. */ }
  }, [answers, initialPackage, ready]);

  useEffect(() => {
    if (!ready || viewedStep.current === answers.step) return;
    if (viewedStep.current !== null) {
      window.scrollTo({ top: 0, behavior: "auto" });
      heading.current?.focus({ preventScroll: true });
    }
    viewedStep.current = answers.step;
    track("booking_step_view", { step: answers.step });
  }, [answers.step, ready]);

  useEffect(() => {
    if (busy) return;
    const order = answers.step === 2 ? ["addressText", "access", "occupancy", "flexible"] : ["fullName", "email", "phone", "heard"];
    const key = order.find((field) => errors[field]);
    if (!key) return;
    const field = document.getElementById(key);
    revealField(field, field?.querySelector<HTMLButtonElement>("button") ?? field);
  }, [errors, answers.step, busy]);

  useEffect(() => {
    if (!addressPanel || busy || answers.step !== 2 || !focusPanel.current) return;
    focusPanel.current = false;
    revealField(typedPanel.current, useTypedButton.current);
  }, [addressPanel, busy, answers.step]);

  useEffect(() => {
    if (showActionError && !pending && actionState.error) revealField(actionError.current);
  }, [actionState, pending, showActionError]);

  useEffect(() => {
    if (!ready || !suggestion || seenSuggestions.current.has(suggestion.kind)) return;
    seenSuggestions.current.add(suggestion.kind);
    track("booking_suggestion_shown", { kind: suggestion.kind });
  }, [ready, suggestion]);

  function update(patch: Partial<BookingAnswers>) {
    if (patch.addressText !== undefined && patch.addressText !== answers.addressText) {
      patch = { ...patch, confirmed: undefined, matched: undefined, addressChecked: false };
      setAddressPanel(null);
      setTypedError(null);
    }
    setAnswers((current) => ({ ...current, ...patch }));
    setErrors({});
    setShowActionError(false);
  }
  function choosePackage(name: string) {
    update({ packageName: name, picks: [], mode: "packages", ...(!name || covers(name, "video") ? { video: false } : {}) });
    setExpanded(false);
  }
  function changeSize(sqft: number) {
    update({ sqft, ...(sqft >= 500 && sqft <= 10000 ? {
      picks: answers.picks.filter((pick) => pickOption(pick, sqft, prices)),
      packageName: tierFor(prices.packages.find((pkg) => pkg.name === answers.packageName)?.tiers, sqft) ? answers.packageName : "",
    } : {}) });
  }
  function addSuggestion() {
    if (!suggestion) return;
    track("booking_suggestion_added", { kind: suggestion.kind });
    if (suggestion.kind === "upgrade" && suggestion.to) choosePackage(suggestion.to);
    else if (suggestion.kind === "video") update({ video: true });
    else if (suggestion.kind === "staging") update({ rooms: (answers.rooms + 1) % 5 });
  }
  function closeOrder() {
    dialog.current?.close();
    orderButton.current?.focus();
  }
  function removeLine(id: string) {
    if (id === "package") update({ packageName: "", step: 1 });
    else if (id.startsWith("single:")) {
      const picks = answers.picks.filter((pick) => `single:${pick.key}` !== id);
      update({ picks, ...(!picks.length ? { step: 1 as const } : {}) });
    } else if (id === "staging") update({ rooms: 0 });
    else update({ [id]: false });
  }
  function openAddressPanel(status: "none" | "down", guess: TypedAddress) {
    update({ confirmed: undefined, addressChecked: false, matched: undefined });
    setTypedValues(guess);
    setTypedError(null);
    focusPanel.current = true;
    setAddressPanel(status);
  }
  async function acceptTypedAddress() {
    const nextErrors = answerErrors(answers, 2);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setChecking(true);
    setTypedError(null);
    try {
      const result = await confirmTypedAddress(typedValues);
      if (!result.ok) { setTypedError(result.reason); return; }
      update({ confirmed: result.typed, matched: undefined, addressChecked: false, step: 3 });
      setAddressPanel(null);
      track("booking_step_done", { step: 2 });
    } catch {
      setTypedError("unavailable");
    } finally {
      setChecking(false);
    }
  }
  async function advanceHome() {
    // With the typed-address panel open, Continue confirms it. It must never re-run the map check and wipe the edits.
    if (addressPanel) { await acceptTypedAddress(); return; }
    const nextErrors = answerErrors(answers, 2);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (answers.confirmed) {
      update({ step: 3 });
      track("booking_step_done", { step: 2 });
      return;
    }
    setChecking(true);
    try {
      const result = await checkAddress(answers.addressText);
      if (result.status !== "match") {
        openAddressPanel(result.status, result.guess);
        return;
      }
      setAddressPanel(null);
      update({ step: 3, confirmed: undefined, addressChecked: true,
        matched: { address: result.address, display: result.display, miles: result.miles, feeCents: result.feeCents } });
      track("booking_step_done", { step: 2 });
    } catch {
      openAddressPanel("down", guessAddress(answers.addressText));
    } finally {
      setChecking(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    if (busy || !validPick) { event.preventDefault(); return; }
    if (answers.step === 1) {
      event.preventDefault();
      track("booking_step_done", { step: 1 });
      update({ step: 2 });
    } else if (answers.step === 2) {
      event.preventDefault();
      void advanceHome();
    } else {
      const nextErrors = answerErrors(answers, 3);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length) { event.preventDefault(); return; }
      setShowActionError(true);
      track("booking_step_done", { step: 3 });
      track("booking_handoff", { result: "start" });
    }
  }
  function errorFor(key: string) {
    return errors[key] ? <p id={`${key}-error`} role="alert" className="mt-1 text-sm text-red-300">{errors[key]}</p> : null;
  }

  return <form action={formAction} onSubmit={submit} noValidate className="min-w-0 pb-28 md:pb-0" aria-busy={busy}>
    <input type="hidden" name="booking" value={JSON.stringify(answers)} />
    <ol aria-label="Booking progress" className="mb-4 grid grid-cols-4 gap-1 text-center text-[11px] text-fg-secondary">
      {["Package", "Home", "You", "Date + pay"].map((label, i) => <li key={label} aria-current={answers.step === i + 1 ? "step" : undefined}
        className={`border-b-2 pb-2 ${answers.step === i + 1 ? "border-crimson text-fg" : "border-white/10"}`}>{label}</li>)}
    </ol>
    <fieldset disabled={busy || !ready} className="min-w-0">
      {answers.step > 1 ? <button type="button" className={linkClass} onClick={() => update({ step: answers.step === 3 ? 2 : 1 })}>Back</button> : null}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 ref={heading} tabIndex={-1} className="font-display text-[23px] font-light tracking-tight text-fg focus:outline-none">
          {answers.step === 1 ? answers.mode === "singles" ? "Pick your services" : "Pick your package" : answers.step === 2 ? "Tell us about the home" : "Who's booking?"}
        </h1>
        {answers.step === 1 ? <a className={`${linkClass} shrink-0 text-xs`} href="https://homes.averyandbryant.com/login">Booked before?</a> : null}
      </div>
      {answers.step === 1 ? <div className="space-y-2">
        <div className="flex items-center gap-3">
          <label htmlFor="sqft" className="shrink-0 text-sm text-fg-secondary">Home size</label>
          <input id="sqft" type="number" inputMode="numeric" min={500} max={10000} step={1} value={answers.sqft || ""}
            onChange={(e) => changeSize(e.target.value === "" ? 0 : Number(e.target.value))} className={`${inputClass} max-w-32 tabular-nums`} aria-describedby={!sized ? "size-help" : undefined} />
          <span className="text-sm text-fg-secondary">sq ft</span>
        </div>
        <input type="range" min={500} max={10000} step={50} value={Math.min(10000, Math.max(500, answers.sqft))}
          onChange={(e) => changeSize(Number(e.target.value))} aria-label="Home size slider" className="min-h-11 w-full accent-crimson" />
        {answers.sqft > 10000 ? <p id="size-help" className="text-sm text-fg-secondary">Homes over 10,000 sq ft get a custom quote. Call <a className="inline-flex min-h-11 items-center underline" href="tel:+15015022925">(501) 502-2925</a> and we&apos;ll price it with you.</p>
          : !sized ? <p id="size-help" className="text-sm text-fg-secondary">Enter at least 500 sq ft to see prices.</p>
          : answers.mode === "packages" ? <>
            {prices.packages.map((pkg) => {
              const tier = tierFor(pkg.tiers, answers.sqft);
              if (!tier) return null;
              const art = packageArt[PACKAGE_NAMES.indexOf(pkg.name as typeof PACKAGE_NAMES[number])];
              const selected = answers.packageName === pkg.name;
              const compact = Boolean(answers.packageName) && !selected;
              const inclusions = pkg.inclusions ?? [];
              return <div key={pkg.name} className="space-y-2">
                <div className={`overflow-hidden rounded-lg border bg-card ${selected ? "border-crimson/60" : "border-white/10"}`}>
                  <button type="button" aria-pressed={selected} onClick={() => choosePackage(togglePick(answers.packageName, pkg.name))}
                    className={`flex min-h-11 w-full items-center gap-3 text-left ${compact ? "px-3 py-2" : "p-2"}`}>
                    {!compact && art ? <Image src={art.src} alt="" width={84} height={84} sizes="84px" className="h-[84px] w-[84px] shrink-0 rounded object-cover" /> : null}
                    <span className="min-w-0 flex-1">
                      <span className={`block font-display text-fg ${compact ? "text-sm" : "text-base leading-tight"}`}>{pkg.name}</span>
                      {!compact ? <span className="mt-1 block text-xs leading-snug text-fg-secondary">{art?.line}</span> : null}
                      {!compact ? <span className="mt-1 block text-base tabular-nums text-fg">{money(tier.price)}</span> : null}
                    </span>
                    {compact ? <span className="shrink-0 text-sm tabular-nums text-fg">{money(tier.price)}</span> : null}
                  </button>
                  {selected ? <div className="border-t border-white/10 px-3 pt-2">
                    {pkg.buildsOn ? <p className="mb-2 text-xs text-fg">Everything in {pkg.buildsOn}, plus:</p> : null}
                    <ul className="space-y-1 text-xs text-fg-secondary">{(expanded ? inclusions : inclusions.slice(0, 3)).map((line) => <li key={line}>{line}</li>)}</ul>
                    {inclusions.length > 3 ? <button type="button" aria-expanded={expanded} className={linkClass} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : `See all ${inclusions.length}`}</button> : <div className="h-2" />}
                  </div> : null}
                </div>
                {selected ? <>
                  <Offer suggestion={suggestion} onAdd={addSuggestion} />
                  {answers.packageName === PACKAGE_NAMES[1] && answers.video ? <button type="button" className={linkClass} onClick={() => update({ video: false })}>Remove the cinematic video</button> : null}
                  {covers(answers.packageName, "staging") ? <p className="text-xs text-fg-secondary">Video, reels, the 3D tour and staging are already in this package.</p> : null}
                </> : null}
              </div>;
            })}
            {!answers.packageName ? <button type="button" className={linkClass} onClick={() => update(switchToSingles(answers, prices))}>Just need one or two services?</button> : null}
          </> : <>
            <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-card px-3">
              {prices.singles.map((service) => {
                const tier = tierFor(service.tiers, answers.sqft);
                if (service.tiers && !tier) return null;
                const options = tier ? [{ label: "", price: tier.price, variantId: tier.variantId }] : service.options;
                return <div key={service.key} className="min-w-0 py-2">
                  {options.map((option, index) => {
                    const checked = answers.picks.some((pick) => pick.key === service.key && pick.option === option.label);
                    return <label key={`${option.label}-${index}`} className="flex min-h-11 cursor-pointer items-center gap-2 py-1 text-sm">
                      <input type="checkbox" checked={checked} className="h-4 w-4 shrink-0 accent-crimson" onChange={() => {
                        const remaining = answers.picks.filter((pick) => pick.key !== service.key);
                        update({ packageName: "", picks: checked ? remaining : [...remaining, { key: service.key, option: option.label }],
                          ...(!checked && service.key === "video" ? { video: false } : {}),
                          ...(!checked && service.key === "twilight" ? { twilight: false } : {}) });
                      }} />
                      <span className="min-w-0 flex-1 text-fg">{service.label}{option.label ? <span className="block text-xs text-fg-secondary">{option.label}</span> : null}</span>
                      <span className="shrink-0 tabular-nums text-fg">{money(option.price)}</span>
                    </label>;
                  })}
                  <button type="button" className={linkClass} aria-expanded={Boolean(samples[service.key])} aria-controls={`samples-${service.key}`}
                    onClick={() => setSamples((current) => ({ ...current, [service.key]: !current[service.key] }))}>{samples[service.key] ? "Hide samples" : "See samples"}</button>
                  <div id={`samples-${service.key}`} hidden={!samples[service.key]}>{samples[service.key] ? <Samples service={service} /> : null}</div>
                </div>;
              })}
            </div>
            <Offer suggestion={suggestion} onAdd={addSuggestion} />
            <button type="button" className={linkClass} onClick={() => update({ mode: "packages", picks: [] })}>See packages instead</button>
          </>}
        {sized && ((answers.mode === "packages" && prices.addons.twilight) || prices.addons.rush) ? <div>
          <button type="button" className={linkClass} aria-expanded={otherAddons} aria-controls="other-addons" onClick={() => setOtherAddons(!otherAddons)}>Other add-ons</button>
          {otherAddons ? <div id="other-addons" className="rounded border border-white/10 bg-card px-3">
            {(["twilight", "rush"] as const).map((key) => prices.addons[key] && (key !== "twilight" || answers.mode === "packages") ? <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-crimson" checked={answers[key]} onChange={(e) => update({ [key]: e.target.checked,
                ...(key === "twilight" && e.target.checked ? { picks: answers.picks.filter((pick) => pick.key !== "twilight") } : {}) })} />
              <span className="flex-1">{key === "twilight" ? "Real twilight shoot" : "Rush delivery, 6 hours"}</span><span>{money(prices.addons[key]!.price)}</span>
            </label> : null)}
          </div> : null}
        </div> : null}
      </div> : answers.step === 2 ? <div className="space-y-4">
        <div>
          <label htmlFor="addressText" className="mb-1 block text-sm">Address</label>
          <input id="addressText" value={answers.addressText} maxLength={200} placeholder="Street, city and ZIP" autoComplete="street-address"
            className={inputClass} aria-invalid={Boolean(errors.addressText)} aria-describedby={`address-hint${errors.addressText ? " addressText-error" : ""}`}
            onChange={(e) => update({ addressText: e.target.value })} />
          {errorFor("addressText")}
          {addressPanel ? <div ref={typedPanel} className="mt-2 space-y-3 rounded border border-white/20 bg-card p-3">
            <p role="alert" className="text-sm leading-relaxed">{addressPanel === "none"
              ? "We couldn't find that address on the map. New builds are often not there yet. Check it, then use it as typed."
              : "We couldn't check that address on the map right now. Check it, then use it as typed."}</p>
            <div>
              <label htmlFor="typedStreet" className="mb-1 block text-sm">Street address</label>
              <input id="typedStreet" className={inputClass} value={typedValues.street} maxLength={120} autoComplete="street-address"
                onChange={(e) => { setTypedValues({ ...typedValues, street: e.target.value }); setTypedError(null); }} />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
              <div>
                <label htmlFor="typedCity" className="mb-1 block text-sm">City</label>
                <input id="typedCity" className={inputClass} value={typedValues.city} maxLength={60} autoComplete="address-level2"
                  onChange={(e) => { setTypedValues({ ...typedValues, city: e.target.value }); setTypedError(null); }} />
              </div>
              <div>
                <label htmlFor="typedZip" className="mb-1 block text-sm">ZIP</label>
                <input id="typedZip" className={inputClass} value={typedValues.zip} inputMode="numeric" maxLength={5} autoComplete="postal-code"
                  onChange={(e) => { setTypedValues({ ...typedValues, zip: e.target.value }); setTypedError(null); }} />
              </div>
            </div>
            {typedError ? <p role="alert" className="text-sm text-red-300">
              {typedError === "invalid" ? "Enter the street, city and a 5 digit ZIP." : typedError === "zip"
                ? <>We can&apos;t book that ZIP online. Call <a href="tel:+15015022925" className="underline">(501) 502-2925</a> and we&apos;ll book it with you.</>
                : <>We couldn&apos;t confirm that address right now. Try again or call <a href="tel:+15015022925" className="underline">(501) 502-2925</a>.</>}
            </p> : null}
            <button ref={useTypedButton} type="button" className={buttonClass} onClick={() => void acceptTypedAddress()}>Use this address</button>
          </div> : null}
          {!addressPanel && answers.confirmed ? <>
            <TravelLine answers={answers} />
            <button type="button" className={`${linkClass} text-xs`} onClick={() => openAddressPanel("none", answers.confirmed!)}>Change</button>
          </> : null}
          <p id="address-hint" className="mt-1 text-xs leading-relaxed text-fg-secondary">Travel is free within 30 miles of our Little Rock office. Past that, the fee shows here.</p>
          {!answers.confirmed ? <TravelLine answers={answers} /> : null}
        </div>
        <fieldset id="access" aria-describedby={errors.access ? "access-error" : undefined}>
          <legend className="mb-2 text-sm">How do we get in?</legend>
          <div className="grid grid-cols-3 gap-2">{(["Lockbox", "Door code", "Someone meets us"] as const).map((access) => <button type="button" key={access}
            aria-pressed={answers.access === access} onClick={() => update({ access, ...(answers.access !== access ? { accessDetail: "" } : {}) })} className={`${buttonClass} ${answers.access === access ? "border-crimson bg-crimson/10" : ""}`}>{access}</button>)}</div>
          {errorFor("access")}
          {answers.access ? <div className="mt-2">
            <label htmlFor="accessDetail" className="mb-1 block text-sm">{answers.access === "Lockbox" ? "Lockbox code" : answers.access === "Door code" ? "Door code" : "Who meets us?"}</label>
            <input id="accessDetail" className={inputClass} maxLength={80} value={answers.accessDetail}
              placeholder={answers.access === "Someone meets us" ? "Name and phone" : undefined}
              autoComplete="off" autoCapitalize="off" spellCheck={false} inputMode="text"
              aria-describedby={answers.access !== "Someone meets us" ? "accessDetail-hint" : undefined}
              onChange={(e) => update({ accessDetail: e.target.value })} />
            {answers.access !== "Someone meets us" ? <p id="accessDetail-hint" className="mt-1 text-xs text-fg-secondary">Optional. You can also text it to us before the shoot.</p> : null}
          </div> : null}
        </fieldset>
        <div>
          <button type="button" className={linkClass} aria-expanded={showGate || Boolean(answers.gateCode)} aria-controls="booking-gate" onClick={() => setShowGate(!showGate)}>Gated community? Add the gate code</button>
          {showGate || answers.gateCode ? <div id="booking-gate">
            <label htmlFor="gateCode" className="mb-1 block text-sm">Gate code</label>
            <input id="gateCode" className={inputClass} maxLength={40} value={answers.gateCode}
              autoComplete="off" autoCapitalize="off" spellCheck={false} inputMode="text" onChange={(e) => update({ gateCode: e.target.value })} />
          </div> : null}
        </div>
        <fieldset id="occupancy" aria-describedby={errors.occupancy ? "occupancy-error" : undefined}>
          <legend className="mb-2 text-sm">Is the home lived in or empty?</legend>
          <div className="grid grid-cols-2 gap-2">{(["Lived in", "Empty"] as const).map((occupancy) => <button key={occupancy} type="button" aria-pressed={answers.occupancy === occupancy}
            onClick={() => update({ occupancy })} className={`${buttonClass} ${answers.occupancy === occupancy ? "border-crimson bg-crimson/10" : ""}`}>{occupancy}</button>)}</div>
          {errorFor("occupancy")}
        </fieldset>
        {answers.occupancy === "Empty" ? <>
          {covers(answers.packageName, "staging") ? <p className="text-xs text-fg-secondary">3 staged rooms are already in your package.</p> : <Offer suggestion={suggestion} onAdd={addSuggestion} />}
        </> : null}
        <fieldset id="flexible" aria-invalid={Boolean(errors.flexible)} aria-describedby={`flexible-hint${errors.flexible ? " flexible-error" : ""}`}>
          <legend className="mb-2 text-sm">Can the time move if we need it to?</legend>
          <div className="grid grid-cols-2 gap-2">{(["Yes", "No"] as const).map((flexible) => <button key={flexible} type="button" aria-pressed={answers.flexible === flexible}
            onClick={() => update({ flexible: answers.flexible === flexible ? "" : flexible })} className={`${buttonClass} ${answers.flexible === flexible ? "border-crimson bg-crimson/10" : ""}`}>{flexible}</button>)}</div>
          {errorFor("flexible")}
          <p id="flexible-hint" className="mt-1 text-xs text-fg-secondary">If yes, we may shift your time on the shoot day to fit the route.</p>
        </fieldset>
        {hasVideo(answers) ? <div>
          <label htmlFor="music" className="mb-1 block text-sm">Music for the video</label>
          <input id="music" className={inputClass} maxLength={150} value={answers.music} aria-describedby="music-hint" onChange={(e) => update({ music: e.target.value })} />
          <p id="music-hint" className="mt-1 text-xs text-fg-secondary">Optional. A style or a link.</p>
        </div> : null}
        <div>
          <button type="button" className={linkClass} aria-expanded={showNote} aria-controls="booking-note" onClick={() => setShowNote(!showNote)}>Add notes for the shoot</button>
          {showNote ? <div id="booking-note"><label htmlFor="note" className="mb-1 block text-sm">What should we capture? Anything we should know?</label>
            <input id="note" className={inputClass} maxLength={300} value={answers.note} placeholder="Hidden pantry, fire pit, a pet at home" onChange={(e) => update({ note: e.target.value })} />
          </div> : null}
        </div>
      </div> : <div className="space-y-4">
        <TravelLine answers={answers} />
        {([{ key: "fullName", label: "Full name", type: "text", autoComplete: "name" }, { key: "email", label: "Email", type: "email", autoComplete: "email" },
          { key: "phone", label: "Mobile phone", type: "tel", autoComplete: "tel" }] as const).map((field) => <div key={field.key}>
          <label htmlFor={field.key} className="mb-1 block text-sm">{field.label}</label>
          <input id={field.key} className={inputClass} type={field.type} autoComplete={field.autoComplete} value={answers[field.key]}
            maxLength={field.key === "email" ? 254 : field.key === "phone" ? 40 : 150} aria-invalid={Boolean(errors[field.key])}
            aria-describedby={errors[field.key] ? `${field.key}-error` : undefined} onChange={(e) => update({ [field.key]: e.target.value })} />
          {errorFor(field.key)}
        </div>)}
        <div>
          <label htmlFor="heard" className="mb-1 block text-sm">How did you hear about us?</label>
          <select id="heard" className={inputClass} required value={answers.heard} aria-invalid={Boolean(errors.heard)}
            aria-describedby={errors.heard ? "heard-error" : undefined} onChange={(e) => update({ heard: e.target.value as BookingAnswers["heard"] })}>
            <option value="">Choose one</option>
            {HEARD_OPTIONS.map((heard) => <option key={heard} value={heard}>{heard}</option>)}
          </select>
          {errorFor("heard")}
        </div>
        {answers.heard === "Realtor" || answers.heard === "Other" ? <div>
          <label htmlFor="referral" className="mb-1 block text-sm">Who can we thank?</label>
          <input id="referral" className={inputClass} maxLength={100} value={answers.referral} placeholder="Name, so we can thank them" onChange={(e) => update({ referral: e.target.value })} />
        </div> : null}
        <p className="rounded border border-white/10 bg-card p-3 text-sm leading-relaxed text-fg-secondary">{travel?.deposit ?? `Half is due when you book: ${money(total / 2)} plus tax. The rest is due before downloads.`}</p>
        {showActionError && !pending && actionState.error ? <div ref={actionError} tabIndex={-1} role="alert" className="space-y-2 text-sm text-red-300">
          <p>{actionState.error}</p>
          {actionState.fallbackUrl ? <a href={actionState.fallbackUrl} className={`${buttonClass} inline-flex items-center`}>Open the booking form</a> : null}
        </div> : null}
      </div>}
    </fieldset>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#111111] px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:static md:mt-6 md:rounded-lg md:border md:p-3">
      <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-lg tabular-nums text-fg">{money(total)} <span className="text-[10px] text-fg-secondary">before tax</span></p>
          {travel?.bar ? <p className="whitespace-nowrap text-[10px] text-fg-secondary">{travel.bar}</p> : null}
          <button ref={orderButton} type="button" className={`${linkClass} text-xs`} disabled={!ready} onClick={() => dialog.current?.showModal()}>See order</button>
        </div>
        <button type="submit" disabled={!ready || busy || !validPick} className="min-h-12 max-w-[58%] rounded bg-crimson px-5 py-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50">
          {pending ? "Opening the calendar" : checking ? "Checking address" : !validPick ? "Pick one to continue" : answers.step === 3 ? "Pick a date" : "Continue"}
        </button>
      </div>
    </div>
    <dialog ref={dialog} role="dialog" aria-modal="true" aria-labelledby="order-title" onCancel={closeOrder}
      onClick={(e) => { if (e.target === e.currentTarget) closeOrder(); }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-[640px] overflow-y-auto rounded-lg border border-white/20 bg-[#111111] p-0 text-fg backdrop:bg-black/70">
      <div className="p-4">
        <div className="flex items-center justify-between gap-3"><h2 id="order-title" className="font-display text-xl">Your order</h2><button type="button" className={buttonClass} onClick={closeOrder}>Close</button></div>
        <ul className="mt-3 divide-y divide-white/10">{lines.map((line) => <li key={line.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="min-w-0">{line.label}</span><div className="shrink-0 text-right"><p className="tabular-nums">{money(line.cents)}</p>
            {line.removable ? <button type="button" disabled={busy} className={linkClass} aria-label={`Remove ${line.label}`} onClick={() => removeLine(line.id)}>Remove</button> : null}
          </div>
        </li>)}</ul>
        <p className="flex justify-between gap-3 border-t border-white/10 pt-3"><span>Total before tax</span><span className="tabular-nums">{money(total)}</span></p>
        {travel ? <p className="mt-1 text-xs text-fg-secondary">{travel.order}</p> : null}
        <p className="mt-2 text-sm text-fg-secondary">For a {answers.sqft.toLocaleString("en-US")} sq ft home.</p>
        <p className="mt-3 text-sm text-fg-secondary">{DEPOSIT_COPY}</p>
      </div>
    </dialog>
  </form>;
}
