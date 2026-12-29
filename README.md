# Sahil Ahamed Shaik — Robotics Portfolio

[View the portfolio](https://sahil86469.github.io/)

A static GitHub Pages portfolio presenting robotics, mechatronics, embedded-systems and learning projects, with photographs, demonstrations and supporting documentation.

## Repository guide

| Location | Purpose |
|---|---|
| [index.html](index.html) | Main portfolio page |
| [app.js](app.js) | Project content and main interface behaviour |
| [project-evidence.js](project-evidence.js) | Additional supporting project records |
| [assets](assets/) | Images, videos and other site assets |
| [documents](documents/) / [docs](docs/) | Supporting portfolio documents |
| [firmware](firmware/) | Uploaded embedded project code |
| [projects](projects/) | Detailed project documentation |

## Calibration project READMEs

- [Two-axis gimbal for three-axis accelerometer testing](projects/accelerometer-calibration-gimbal/): hardware, architecture, six-pose sensor observations and mechanical development.
- [PFT calibration rig](projects/pft-calibration/): actuator/load-cell integration, measured drift and contact-head concept.

These are ongoing prototypes. Their documentation separates completed observations from targets and unvalidated design proposals.

## Project repositories

- [Pathplanning-3d-pointcloud](https://github.com/sahil86469/Pathplanning-3d-pointcloud)
- [Support_files](https://github.com/sahil86469/Support_files)
- [AI-knee](https://github.com/sahil86469/AI-knee)
- [Sanitization_robot](https://github.com/sahil86469/Sanitization_robot)
- [knee_rehablitation](https://github.com/sahil86469/knee_rehablitation)
- [borewell_robot](https://github.com/sahil86469/borewell_robot)
- [Swarm_robotics](https://github.com/sahil86469/Swarm_robotics)
- [moveit](https://github.com/sahil86469/moveit)
- [VR](https://github.com/sahil86469/VR)
- [solidworks](https://github.com/sahil86469/solidworks)
- [MOMA_project](https://github.com/sahil86469/MOMA_project)

Individual READMEs explain whether a repository contains runnable source, notebook experiments, CAD, supporting reports or a demonstration only. Source code in a separate repository is not automatically included in this site.

## Local preview

From a local copy of this repository:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. Keep the directory structure intact so relative asset links work. A static server previews the website; it does not run robot firmware or ROS software.

## Updating content

Edit project descriptions in the source file that defines the relevant view, place assets in their existing directories and check relative links before committing. GitHub Pages serves the repository according to its configured Pages settings.

Retain original project credits and third-party attribution. Do not convert design targets into measured results without supporting tests.

[Previous deployment notes](README.previous.md) are preserved for reference.
