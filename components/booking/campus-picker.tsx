"use client"

import Link from "next/link"
import { Check, ChevronDown, GraduationCap, Search } from "lucide-react"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"

import {
  CAMPUSES,
  getCampusById,
  type Campus,
  type CampusId,
} from "@/lib/campuses"

type CampusPickerProps = {
  value: CampusId | null
  onChange: (id: CampusId) => void
  variant?: "tile" | "field"
  label?: string
  id?: string
  open?: boolean
  setOpen?: (open: boolean) => void
  error?: boolean
  allowFull?: boolean
}

function plain(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9 ]/g, "")
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close()
    }
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      close()
      ref.current?.querySelector<HTMLElement>("[data-trigger]")?.focus()
    }
    document.addEventListener("pointerdown", down)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", down)
      document.removeEventListener("keydown", key)
    }
  }, [open, close])
  return ref
}

function useDropUp(open: boolean, ref: React.RefObject<HTMLDivElement | null>, need: number) {
  const [up, setUp] = useState(false)
  useLayoutEffect(() => {
    const trigger = open
      ? ref.current?.querySelector("[data-trigger]")
      : null
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    setUp(window.innerHeight - rect.bottom < need && rect.top - 76 > need)
  }, [open, need, ref])
  return up ? " up" : ""
}

export function CampusPicker({
  value,
  onChange,
  variant = "field",
  label,
  id = "campus",
  open: openProp,
  setOpen: setOpenProp,
  error,
  allowFull = false,
}: CampusPickerProps) {
  const [openOwn, setOpenOwn] = useState(false)
  const open = openProp ?? openOwn
  const setOpen = setOpenProp ?? setOpenOwn
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(0)
  const close = () => setOpen(false)
  const ref = useDismiss(open, close)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const up = useDropUp(open, ref, 450)
  const picked = getCampusById(value)
  const hits = CAMPUSES.filter((campus) =>
    plain([campus.short, campus.name, campus.city].join(" ")).includes(
      plain(query).trim()
    )
  )

  const toggle = () => {
    if (!open) {
      setQuery("")
      setAt(Math.max(0, CAMPUSES.findIndex((campus) => campus.id === value)))
    }
    setOpen(!open)
  }

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    const box = listRef.current
    const selected = box?.querySelector("[aria-selected=true]")
    if (box && selected instanceof HTMLElement) {
      box.scrollTop = Math.max(0, selected.offsetTop - box.clientHeight / 2)
    }
  }, [at, open])

  const isFull = (campus: Campus) => campus.full && !allowFull

  const choose = (campus: Campus) => {
    if (isFull(campus)) return
    onChange(campus.id)
    setOpen(false)
    ref.current?.querySelector<HTMLElement>("[data-trigger]")?.focus({
      preventScroll: true,
    })
  }

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setAt((index) => Math.min(index + 1, hits.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setAt((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (hits[at]) choose(hits[at])
    } else if (event.key === "Tab") {
      setOpen(false)
    }
  }

  const codeClass = picked
    ? `tile-code${picked.short.length > 7 ? " xs" : picked.short.length > 5 ? " sm" : ""}`
    : "tile-code"

  return (
    <div
      className={`cp cp-${variant}${open ? " is-open" : ""}${error ? " has-error" : ""}`}
      ref={ref}
    >
      {variant === "tile" ? (
        <button
          type="button"
          data-trigger
          className="tile tile-campus"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={toggle}
        >
          <span className="tile-label">{label}</span>
          {picked ? (
            <span className={codeClass} key={picked.id}>
              {picked.short}
            </span>
          ) : (
            <span className="tile-empty">Choose your university</span>
          )}
          {picked ? <span className="tile-sub">{picked.name}</span> : null}
          <span className="tile-chev">
            <ChevronDown size={20} />
          </span>
        </button>
      ) : (
        <button
          type="button"
          data-trigger
          id={id}
          className="field-btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={toggle}
        >
          <GraduationCap size={19} color="var(--brand-primary)" />
          <span className={picked ? "" : "ph"}>
            {picked ? picked.name : "Choose your university"}
          </span>
          <ChevronDown color="var(--text-muted)" />
        </button>
      )}
      {open ? (
        <div className={`pop cp-pop${up}`}>
          <div className="cp-search">
            <Search size={18} color="var(--text-muted)" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-label="Search universities"
              aria-activedescendant={hits[at] ? `${id}-${hits[at].id}` : undefined}
              autoComplete="off"
              placeholder="Search by name or city"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setAt(0)
              }}
              onKeyDown={onKey}
            />
          </div>
          <ul role="listbox" id={`${id}-list`} ref={listRef} aria-label="Universities">
            {hits.map((campus, index) => (
              <li key={campus.id} role="presentation">
                {index === 0 || hits[index - 1]?.region !== campus.region ? (
                  <div className="cp-region">{campus.region}</div>
                ) : null}
                <div
                  role="option"
                  id={`${id}-${campus.id}`}
                  aria-selected={index === at}
                  aria-disabled={isFull(campus) || undefined}
                  className={`cp-opt${campus.id === value ? " is-picked" : ""}${isFull(campus) ? " is-full" : ""}`}
                  onPointerMove={() => index !== at && setAt(index)}
                  onClick={() => choose(campus)}
                >
                  <span className="cp-code">{campus.short}</span>
                  <span className="cp-name">
                    {campus.name}
                    <small>{campus.city}</small>
                  </span>
                  {isFull(campus) ? <span className="tag-full">Fully booked</span> : null}
                  {campus.id === value ? (
                    <Check size={18} color="var(--brand-primary)" strokeWidth={3} />
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
            {!hits.length ? <p className="cp-none">We&apos;re not at that campus yet.</p> : null}
          <Link className="cp-foot" href="/contact">
            Don&apos;t see your campus? Tell us where to go next.
          </Link>
        </div>
      ) : null}
    </div>
  )
}
