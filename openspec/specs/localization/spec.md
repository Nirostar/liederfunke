# localization Specification

## Purpose

Let people use the interface in their own language and make new languages easy to contribute.

## Requirements

### Requirement: English and German
The app SHALL offer its interface in English and German, start in the language of the device, and fall back to English.

#### Scenario: Device set to French
- **WHEN** the device uses a language that is not available
- **THEN** the interface is in English

#### Scenario: Changing the language
- **WHEN** a person chooses another language
- **THEN** the interface changes at once and the choice is remembered

### Requirement: Song language
Songs SHALL stay in their own language, and their language SHALL be exposed to assistive technology.

#### Scenario: German song in the English interface
- **WHEN** a screen reader reads a German song while the interface is in English
- **THEN** the lyrics are announced as German

### Requirement: Complete translations
Every language SHALL contain the same texts.

#### Scenario: Missing text
- **WHEN** a translation lacks a text that English has
- **THEN** the automated tests fail
