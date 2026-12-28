import Std

/- An axis is in units of one frame. Each pane uses the same x and y map.
   This models the real-valued calculation with exact rationals.
   Browser tests check the floating-point implementation and CSS layout. -/
namespace Compare

def bound (z t : Rat) : Rat := max (1 - z) (min t 0)

def project (z t source : Rat) : Rat := t + source * z

def anchored (z t next p q : Rat) : Rat := q - (p - t) * next / z

theorem covers (z t : Rat) (hz : 1 ≤ z) :
    project z (bound z t) 0 ≤ 0 ∧ 1 ≤ project z (bound z t) 1 := by
  unfold project bound
  grind

theorem reset (t u : Rat) : project 1 (bound 1 t) u = u := by
  unfold project bound
  grind

theorem sharedRelativePoint (z t u widthA widthB : Rat) :
    (widthA * project z (bound z t) u) * widthB =
    (widthB * project z (bound z t) u) * widthA := by
  grind

theorem keepsAnchor (z t next p q u : Rat) (hz : 1 ≤ z)
    (finger : p = project z t u)
    (fits : 1 - next ≤ anchored z t next p q ∧ anchored z t next p q ≤ 0) :
    project next (bound next (anchored z t next p q)) u = q := by
  have exactBound : bound next (anchored z t next p q) = anchored z t next p q := by
    unfold bound
    grind
  rw [exactBound]
  unfold project at *
  unfold anchored
  grind

end Compare
