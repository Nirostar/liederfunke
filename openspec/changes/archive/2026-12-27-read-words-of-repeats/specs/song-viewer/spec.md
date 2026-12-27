## ADDED Requirements

### Requirement: Words of repeats
Where a repeat has its own words for each pass, the app SHALL assign them to the pass instead of counting them as verses.

#### Scenario: Two passes with different words
- **WHEN** a repeated section has the lines `1.`, a line without a number, `2.` and another line without a number
- **THEN** the song has two verses, and the lyrics view shows the section twice in each verse with the words of the first and the second pass

#### Scenario: Comment names the pass
- **WHEN** a repeated section has two lines of words without numbers and `% pass: 2` stands before the second one
- **THEN** the second line is sung on the second pass of every verse, whatever the number of verses

#### Scenario: Same words in both passes
- **WHEN** a repeated section has one line of words per verse
- **THEN** the lyrics view shows the section once

#### Scenario: Highlighting the second pass
- **WHEN** the second pass of a repeat is played
- **THEN** both views highlight the words of the second pass

#### Scenario: One line for several verses
- **WHEN** a line of words begins with `1-4.`
- **THEN** it belongs to the verses 1 to 4
