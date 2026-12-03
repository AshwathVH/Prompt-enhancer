from .patterns import build_entity_patterns


def add_prompt_entity_rules(nlp):
    ruler = nlp.add_pipe(
        "entity_ruler",
        name="prompt_entity_ruler",
        before="ner",
        config={"overwrite_ents": True},
    )
    ruler.add_patterns(build_entity_patterns(nlp))
    return nlp


def normalize_entity(span):
    normalized = ""
    previous = None
    for token in span:
        if token.is_space or not token.text.strip():
            continue
        lemma = token.text.casefold().strip()
        if not normalized or token.is_punct or (previous is not None and previous.is_punct):
            normalized += lemma
        else:
            normalized += f" {lemma}"
        previous = token
    normalized = normalized.strip(" ,.;:!?")
    return normalized or " ".join(span.text.casefold().split())


def extract_entities(doc):
    entities = []
    for span in doc.ents:
        entities.append(
            {
                "text": span.text,
                "label": span.label_,
                "normalized": normalize_entity(span),
            }
        )
    return entities