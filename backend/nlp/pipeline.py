import os
from functools import lru_cache

import spacy

from .entities import add_prompt_entity_rules, extract_entities
from .key_value import extract_key_values


class NLPConfigurationError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def load_nlp():
    model_name = os.getenv("PROMPT_NLP_MODEL", "en_core_web_sm")
    try:
        nlp = spacy.load(model_name)
    except (OSError, ImportError) as error:
        raise NLPConfigurationError(
            f"spaCy model '{model_name}' is unavailable. Install it with "
            "'python -m spacy download en_core_web_sm'."
        ) from error

    missing = {"parser", "lemmatizer", "tagger", "ner"} - set(nlp.pipe_names)
    if missing:
        raise NLPConfigurationError(
            f"spaCy model '{model_name}' lacks required components: {', '.join(sorted(missing))}."
        )

    return add_prompt_entity_rules(nlp)


def analyze_prompt(enhanced_prompt):
    doc = load_nlp()(enhanced_prompt)
    return {
        "entities": extract_entities(doc),
        "key_values": extract_key_values(doc),
    }