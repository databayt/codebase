"use client"

import * as React from "react"

import { NumberStepper } from "@/components/atom/number-stepper"

export default function NumberStepperDemo() {
  const [guests, setGuests] = React.useState(2)

  return <NumberStepper value={guests} onValueChange={setGuests} min={1} max={16} label="Guests" />
}
