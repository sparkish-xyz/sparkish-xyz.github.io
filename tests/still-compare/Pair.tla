---------------------------- MODULE Pair ----------------------------
EXTENDS Naturals
CONSTANTS Limit, Guard
VARIABLES generation, pending, decoding, stage, expected, visible
vars == <<generation, pending, decoding, stage, expected, visible>>
NoPair == 0
Sample == <<NoPair, NoPair>>

Init == /\ generation = 0
        /\ pending = NoPair
        /\ decoding = NoPair
        /\ stage = 0
        /\ expected = NoPair
        /\ visible = Sample

\* A new selection invalidates all older work and immediately clears both panes.
Choose == /\ generation < Limit
          /\ generation' = generation + 1
          /\ pending' = generation'
          /\ expected' = generation'
          /\ visible' = Sample
          /\ UNCHANGED <<decoding, stage>>

Reset == /\ pending' = NoPair /\ expected' = NoPair /\ visible' = Sample
         /\ UNCHANGED <<generation, decoding, stage>>

\* Cancel a picker while a pair is loading. A completed pair can stay visible.
Cancel == /\ pending # NoPair
          /\ pending' = NoPair /\ expected' = NoPair
          /\ UNCHANGED <<generation, decoding, stage, visible>>

Start == /\ decoding = NoPair /\ pending # NoPair
         /\ decoding' = pending /\ stage' = 1
         /\ UNCHANGED <<generation, pending, expected, visible>>

First == /\ stage = 1
         /\ stage' = 2
         /\ UNCHANGED <<generation, pending, decoding, expected, visible>>

Finish(ok) ==
    /\ decoding # NoPair
    /\ ok => stage = 2
    /\ visible' = IF ok /\ (~Guard \/ pending = decoding)
                  THEN <<decoding, decoding>> ELSE visible
    /\ pending' = IF pending = decoding THEN NoPair ELSE pending
    /\ decoding' = NoPair /\ stage' = 0
    /\ UNCHANGED <<generation, expected>>

Next == Choose \/ Reset \/ Cancel \/ Start \/ First \/ Finish(TRUE) \/ Finish(FALSE)
CurrentPair == visible = Sample \/ visible = <<expected, expected>>
SingleDecoder == (stage = 0) <=> (decoding = NoPair)
=====================================================================
