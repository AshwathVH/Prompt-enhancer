import unittest

from nlp.pipeline import analyze_prompt


class PromptNLPTests(unittest.TestCase):
    def test_build_python_web_application(self):
        result = analyze_prompt(
            "Build a Python web application for college students using FastAPI and PostgreSQL."
        )
        values = result["key_values"]

        self.assertEqual(values["intent"], "build")
        self.assertEqual(values["task"], "web application")
        self.assertIsNone(values["domain"])
        self.assertEqual(values["target_audience"], ["college students"])
        self.assertEqual(values["programming_languages"], ["python"])
        self.assertEqual(values["frameworks"], ["fastapi"])
        self.assertEqual(values["databases"], ["postgresql"])

    def test_ecommerce_features_and_goal(self):
        result = analyze_prompt(
            "Create a responsive e-commerce website for selling electronic gadgets "
            "with user authentication and online payment."
        )
        values = result["key_values"]

        self.assertEqual(values["task"], "e-commerce website")
        self.assertEqual(values["domain"], "e-commerce")
        self.assertEqual(values["goal"], "sell electronic gadgets")
        self.assertEqual(values["constraints"], ["responsive"])
        self.assertEqual(values["features"], ["user authentication", "online payment"])

    def test_crop_disease_detection(self):
        result = analyze_prompt(
            "Develop a machine learning project for crop disease detection "
            "using Python and TensorFlow."
        )
        values = result["key_values"]

        self.assertEqual(values["intent"], "develop")
        self.assertEqual(values["goal"], "detect crop disease")
        self.assertEqual(values["technologies"], ["machine learning"])
        self.assertEqual(values["programming_languages"], ["python"])
        self.assertEqual(values["frameworks"], ["tensorflow"])

    def test_report_domain_and_location(self):
        result = analyze_prompt("Write a report about renewable energy in India.")
        values = result["key_values"]

        self.assertEqual(values["intent"], "write")
        self.assertEqual(values["task"], "report")
        self.assertEqual(values["domain"], "renewable energy")
        self.assertEqual(values["output_format"], "report")
        self.assertEqual(values["location"], ["India"])
        self.assertEqual(values["target_audience"], [])

    def test_explicit_output_requirements_from_generated_prompt(self):
        result = analyze_prompt(
            "Write a report on renewable energy in India, including its current status, "
            "key players, challenges, and future outlook."
        )

        self.assertEqual(
            result["key_values"]["output_requirements"],
            ["current status", "key players", "challenges", "future outlook"],
        )

    def test_forest_essay_includes_focus_clause_and_domain(self):
        result = analyze_prompt(
            "write an essay on forest, including its ecological importance, biodiversity, "
            "and human interaction, with a focus on the role of forests in climate "
            "regulation and conservation efforts"
        )
        values = result["key_values"]

        self.assertEqual(values["domain"], "forest")
        self.assertEqual(
            values["output_requirements"],
            [
                "ecological importance",
                "biodiversity",
                "human interaction",
                "the role of forests in climate regulation and conservation efforts",
            ],
        )

    def test_entities_are_separate_from_key_values(self):
        result = analyze_prompt("Build a Python application for students.")

        self.assertIn("entities", result)
        self.assertIn("key_values", result)
        self.assertTrue(
            any(
                entity["text"] == "Python"
                and entity["label"] == "PROGRAMMING_LANGUAGE"
                and entity["normalized"] == "python"
                for entity in result["entities"]
            )
        )


if __name__ == "__main__":
    unittest.main()