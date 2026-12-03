import re

from .entities import normalize_entity

ARTICLE_PREFIX = re.compile(r"^(?:a|an|the)\s+", flags=re.IGNORECASE)


def _unique(values):
    result = []
    seen = set()
    for value in values:
        normalized = value.casefold().strip()
        if normalized and normalized not in seen:
            seen.add(normalized)
            result.append(value.strip())
    return result


def _object_phrase(doc, action):
    object_token = next(
        (
            child
            for child in action.children
            if child.dep_ in {"obj", "dobj", "attr", "oprd"}
            and child.pos_ in {"NOUN", "PROPN"}
        ),
        None,
    )
    if object_token is None:
        return None

    chunk = next(
        (chunk for chunk in doc.noun_chunks if chunk.root == object_token),
        None,
    )
    if chunk is None:
        return object_token.text
    excluded_labels = {
        "CONSTRAINT",
        "PROGRAMMING_LANGUAGE",
        "TECHNOLOGY",
        "FRAMEWORK",
        "DATABASE",
    }
    excluded_tokens = {
        token.i
        for span in doc.ents
        if span.label_ in excluded_labels
        for token in span
    }
    phrase = "".join(
        token.whitespace_ if token.i in excluded_tokens else token.text_with_ws
        for token in chunk
    )
    phrase = re.sub(r"\s+", " ", phrase)
    return ARTICLE_PREFIX.sub("", phrase).strip()


def _goal_from_cue(doc):
    goal_cues = {
        "in order to": "",
        "to detect": "detect ",
        "to improve": "improve ",
        "to monitor": "monitor ",
        "to support": "support ",
        "to help": "help ",
        "selling": "sell ",
        "tracking": "track ",
        "monitoring": "monitor ",
    }
    lowered = doc.text.casefold()
    for cue, prefix in goal_cues.items():
        cue_start = lowered.find(cue)
        if cue_start < 0:
            continue
        start = cue_start + len(cue)
        sentence_end = next(
            (index for index in (lowered.find(".", start), lowered.find(";", start)) if index >= 0),
            len(doc.text),
        )
        candidate = doc.text[start:sentence_end].strip(" ,:")
        candidate = re.split(r"\b(?:using|with|by|and)\b", candidate, maxsplit=1, flags=re.IGNORECASE)[0]
        if candidate:
            return f"{prefix}{candidate.strip()}".strip()

    for span in doc.ents:
        if span.label_ == "DOMAIN" and "disease" in span.text.casefold():
            following = doc[span.end:span.end + 2]
            if any(token.lower_ == "detection" for token in following):
                return f"detect {span.text.casefold()}"
    return None


def _output_requirements(doc):
    requirements = []
    for token in doc:
        if token.lemma_.casefold() not in {"include", "contain", "provide", "cover", "address"}:
            continue
        pending = [
            child
            for child in token.children
            if child.dep_ in {"obj", "dobj", "pobj", "attr"}
        ]
        seen = set()
        while pending:
            requirement = pending.pop(0)
            if requirement.i in seen:
                continue
            seen.add(requirement.i)

            chunk = next(
                (chunk for chunk in doc.noun_chunks if chunk.root == requirement),
                None,
            )
            if chunk is None:
                requirements.append(requirement.text)
            else:
                phrase = "".join(
                    part.text_with_ws
                    for part in chunk
                    if part.dep_ != "poss"
                ).strip()
                if phrase:
                    requirements.append(phrase)

            pending.extend(child for child in requirement.children if child.dep_ == "conj")

    focus_match = re.search(
        r"\b(?:with\s+)?(?:a\s+)?focus\s+on\s+(.+?)(?=[.;]|$)",
        doc.text,
        flags=re.IGNORECASE,
    )
    if focus_match:
        requirements.append(focus_match.group(1).strip(" ,:"))

    return _unique(requirements)


def extract_key_values(doc):
    by_label = {}
    for span in doc.ents:
        by_label.setdefault(span.label_, []).append(span)

    task_span = next(iter(by_label.get("TASK", [])), None)
    action = doc[task_span.start] if task_span is not None else None
    intent = action.lemma_.casefold() if action is not None else None
    task = _object_phrase(doc, action) if action is not None else None

    def values(label):
        return _unique(normalize_entity(span) for span in by_label.get(label, []))

    output_formats = values("OUTPUT_FORMAT")
    platforms = set()
    for token in doc:
        word = token.lower_
        if word in {"web", "website", "webpage"}:
            platforms.add("web")
        elif word in {"android", "ios", "iphone", "ipad"}:
            platforms.add("mobile")
        elif word in {"desktop", "windows", "macos", "linux"}:
            platforms.add("desktop")

    locations = [
        span
        for span in doc.ents
        if span.label_ in {"GPE", "LOC", "FAC"}
    ]

    domains = values("DOMAIN")
    goal = _goal_from_cue(doc)
    return {
        "intent": intent,
        "task": task,
        "domain": domains[0] if domains else None,
        "goal": goal,
        "target_audience": values("TARGET_AUDIENCE"),
        "technologies": values("TECHNOLOGY"),
        "programming_languages": values("PROGRAMMING_LANGUAGE"),
        "frameworks": values("FRAMEWORK"),
        "databases": values("DATABASE"),
        "features": values("FEATURE"),
        "constraints": values("CONSTRAINT"),
        "output_requirements": _output_requirements(doc),
        "output_format": output_formats[0] if output_formats else None,
        "platform": sorted(platforms)[0] if platforms else None,
        "location": _unique(span.text for span in locations),
        "other_requirements": [],
    }