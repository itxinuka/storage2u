"use client"

import { Button } from "@/components/ui/button"

export function BlogLetter() {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
      }}
    >
      <div>
        <input
          type="email"
          aria-label="Email address"
          autoComplete="email"
          placeholder="you@school.ca"
        />
      </div>
      <Button size="lg" type="submit" variant="secondary">
        Subscribe
      </Button>
    </form>
  )
}
