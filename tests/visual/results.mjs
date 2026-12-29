/** @file A label can approve differences, never a broken capture or a partial run. */
import { readFileSync, writeFileSync } from 'node:fs';

export default class Results {
  errors = false;

  onError() {
    this.errors = true;
  }

  onBegin(config, suite) {
    this.tests = suite.allTests();
  }

  onEnd({ status }) {
    const shots = JSON.parse(readFileSync('.visual/plan.json'));
    const byTitle = new Map(shots.map((shot) => [shot.title, shot]));
    const changes = [];
    if (
      this.errors ||
      this.tests.length !== shots.length ||
      !['passed', 'failed'].includes(status)
    )
      return;
    for (const test of this.tests) {
      const result = test.results[0];
      if (result?.status === 'passed') continue;
      const change = result?.annotations.find(
        ({ type }) => type === 'picture',
      )?.description;
      if (!change || result.status !== 'failed' || result.errors.length !== 1)
        return;
      const {
        id: story,
        skin,
        variation,
        width,
        label,
      } = byTitle.get(test.title);
      changes.push({ story, skin, variation, width, label, status: change });
    }
    writeFileSync(
      '.visual/results.json',
      JSON.stringify({ total: shots.length, changes }),
    );
  }
}
