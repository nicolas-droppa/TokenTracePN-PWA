"""
The Petri net your functions receive as `net`.

    net.places        tuple[str]   place ids in declaration order
    net.transitions   tuple[str]   transition ids in declaration order
    net.marking       tuple[int]   initial marking, in the order of net.places
    net.arcs          tuple[Arc]
    net.label(id)     label of a place or transition (its id when it has none)

    arc.place         id of the place
    arc.transition    id of the transition
    arc.direction     "pt" (place -> transition) or "tp" (transition -> place)
    arc.type          "regular" | "read" | "inhibitor" | "reset"
    arc.weight        int (a reset arc has weight 1)

Everything is read-only, so a function cannot change the net by mistake.
"""
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Arc:
    place: str
    transition: str
    direction: str
    type: str = "regular"
    weight: int = 1


@dataclass(frozen=True)
class Net:
    places: tuple
    transitions: tuple
    marking: tuple
    arcs: tuple
    labels: dict = field(default_factory=dict, compare=False, repr=False)

    def label(self, element_id):
        """Label of a place or transition, its id when it has no label."""
        return self.labels.get(element_id) or element_id

    @classmethod
    def from_json(cls, data):
        """Net from the JSON the app sends."""
        places = tuple(data.get("places", ()))
        marking = tuple(int(tokens) for tokens in data.get("marking", (0,) * len(places)))
        return cls(
            places=places,
            transitions=tuple(data.get("transitions", ())),
            marking=marking,
            arcs=tuple(
                Arc(
                    place=arc["place"],
                    transition=arc["transition"],
                    direction=arc["direction"],
                    type=arc.get("type", "regular"),
                    weight=int(arc.get("weight", 1)),
                )
                for arc in data.get("arcs", ())
            ),
            labels=dict(data.get("labels", {})),
        )
