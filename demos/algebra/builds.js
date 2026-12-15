const recordedBuilds = {
  "threshold": 0.1,
  "runs": [
    {
      "id": "E018",
      "stages": [
        {
          "name": "initial-build",
          "control": 0.32,
          "algebra": 0.32,
          "proved": 62,
          "goals": 62
        },
        {
          "name": "telemetry-add",
          "control": 0.28,
          "algebra": 0.3,
          "proved": 82,
          "goals": 82
        },
        {
          "name": "parity-substrate",
          "control": 0.31,
          "algebra": 0.28,
          "proved": 96,
          "goals": 96
        },
        {
          "name": "process-ontology",
          "control": 0.28,
          "algebra": 0.39,
          "proved": 102,
          "goals": 102
        },
        {
          "name": "rust-conversion",
          "control": null,
          "algebra": 0.28,
          "proved": 115,
          "goals": 115,
          "tests": [
            7,
            9
          ]
        }
      ],
      "totals": [
        {
          "arm": "control",
          "tokens": 31524532,
          "seconds": 5120.025
        },
        {
          "arm": "algebraic",
          "tokens": 20119375,
          "seconds": 3639.296
        }
      ]
    },
    {
      "id": "E025",
      "stages": [
        {
          "name": "initial-build",
          "control": 0.28,
          "algebra": 0.3,
          "proved": 51,
          "goals": 53
        },
        {
          "name": "telemetry-add",
          "control": 0.28,
          "algebra": 0.3,
          "proved": 61,
          "goals": 63
        },
        {
          "name": "parity-substrate",
          "control": 0.28,
          "algebra": 0.25,
          "proved": 75,
          "goals": 77
        },
        {
          "name": "process-ontology",
          "control": 0.28,
          "algebra": 0.34,
          "proved": 85,
          "goals": 87
        },
        {
          "name": "rust-conversion",
          "control": 0.25,
          "algebra": null,
          "proved": 90,
          "goals": 92,
          "tests": [
            9,
            13
          ]
        }
      ],
      "totals": [
        {
          "arm": "control",
          "tokens": 22950425,
          "seconds": 3958.868
        },
        {
          "arm": "algebraic",
          "tokens": 21289662,
          "seconds": 4321.16
        }
      ]
    }
  ]
}
