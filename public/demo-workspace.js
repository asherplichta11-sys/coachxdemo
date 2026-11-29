(() => {
  'use strict';

  const goal = 225;
  const shootingStorageKey = 'coachx:demo:shooting:v1';
  let shootingSessions = [];

  const opponents = [
    {name:'Redwood Ridge', players:['Nolan Beck', 'Mason Holt', 'Avery Ford', 'Tristan Gale', 'Caleb Shaw']},
    {name:'Silver Creek Prep', players:['Jace Flint', 'Dylan Moss', 'Carter Flynn', 'Rory Banks', 'Grant Adler']},
    {name:'Harbor Point', players:['Jamie Blake', 'Tyler Wolfe', 'Owen Rivers', 'Quinn Pike', 'Andre Fields']},
    {name:'Northgate Academy', players:['Evan Nash', 'Leo Hart', 'Kieran Lowe', 'Sawyer Brooks', 'Dominic Lake']},
    {name:'Cedar Vale', players:['Kai Boone', 'Damon Cross', 'Alex Key', 'Logan Nash', 'Wyatt Burke']},
  ];
  const tendencies = [
    'Keep him out of the middle in pick-and-roll.',
    'Close out under control. Looks for a catch-and-shoot three.',
    'Runs the wing in transition. Make first contact.',
    'Crashes the offensive glass from the weak side.',
    'Front the post early and help on the lob.',
  ];
  const alumniGame = {
    date:'2026-11-18', opponent:'Halcyon College', location:'Home',
    status:'Final', score:'75–68', minutes:28, points:12, rebounds:4, assists:3,
    fieldGoalsMade:4, fieldGoalsAttempted:9, threePointersMade:2,
    threePointersAttempted:5, freeThrowsMade:2, freeThrowsAttempted:2,
  };

  function opponentBoxScore(points, players) {
    const shares = [.26, .23, .20, .17];
    let remaining = points;
    return Object.fromEntries(players.map((player, index) => {
      const scored = index < shares.length ? Math.round(points * shares[index]) : remaining;
      remaining -= scored;
      const threePointers = index < 3 ? Math.floor(scored / 7) : 0;
      const twoPointers = Math.floor((scored - 3 * threePointers) / 2);
      const freeThrows = scored - 3 * threePointers - 2 * twoPointers;
      return [player.id, {
        points: scored, fgm: twoPointers + threePointers, fga: twoPointers + threePointers + 4,
        tpm: threePointers, tpa: index < 3 ? threePointers + 2 : 0,
        ftm: freeThrows, fta: freeThrows + 1, rebounds: 2 + index, assists: Math.max(0, 5 - index),
      }];
    }));
  }

  function prepare(seed) {
    const workspace = structuredClone(seed);
    const teams = new Map();
    for (const game of workspace.games) {
      const sample = opponents.find(team => team.name === game.opponent);
      if (!sample) continue;
      const slug = sample.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const id = 'demo-opponent-' + slug;
      if (!teams.has(id)) {
        const players = sample.players.map((name, index) => ({
          id: id + '-' + index,
          number: String([2, 5, 11, 21, 34][index]),
          name,
          position: ['PG', 'SG', 'SF', 'PF', 'C'][index],
          grade: ['SR', 'JR', 'SR', 'SO', 'JR'][index],
          notes: tendencies[index],
        }));
        teams.set(id, {
          id, name: sample.name, players, sources: [],
          notes: 'Match up in transition and finish possessions with a rebound.',
          rosterCheckedAt: new Date().toISOString(),
          rosterSyncMessage: 'Fictional sample roster loaded.',
        });
      }
      game.opponentTeamId = id;
      if (Number.isInteger(game.opponentPoints)) {
        game.opponentPlayerStats = opponentBoxScore(game.opponentPoints, teams.get(id).players);
      }
    }
    workspace.opponentTeams = [...teams.values()];
    workspace.collegeAlumni = [{
      id:'demo-alumnus', name:'Reese Navarro', college:'Larkspur College',
      team:'Larkspur Owls', classYear:'Sophomore', position:'G', jerseyNumber:12,
      status:'updated', lastUpdated:alumniGame.date,
      schedule:[alumniGame], gameStats:[alumniGame], recentGames:[alumniGame],
      stats:{
        gamesPlayed:1, minutesTotal:28, minutesPerGame:28, pointsTotal:12,
        pointsPerGame:12, reboundsTotal:4, reboundsPerGame:4, assistsTotal:3,
        assistsPerGame:3, fieldGoalsMade:4, fieldGoalsAttempted:9,
        threePointersMade:2, threePointersAttempted:5, freeThrowsMade:2, freeThrowsAttempted:2,
      },
    }];
    return workspace;
  }

  function readShootingSessions() {
    try {
      const saved = JSON.parse(localStorage.getItem(shootingStorageKey));
      if (Array.isArray(saved)) shootingSessions = saved;
    } catch {
      // A private window or an unavailable store can use in-memory sessions.
    }
    return shootingSessions;
  }

  function saveShootingSessions(sessions) {
    shootingSessions = sessions;
    try {
      localStorage.setItem(shootingStorageKey, JSON.stringify(sessions));
    } catch {
      // Keep the current tab usable when persistent storage is unavailable.
    }
  }

  function shootingRequest(path, method, body) {
    const sessions = readShootingSessions();
    if (path === '/api/tiger-shooting' && method === 'GET') {
      return {sessions: structuredClone(sessions)};
    }
    if (method !== 'POST') throw new Error('This Team Shooting action is unavailable.');

    if (path === '/api/tiger-shooting' && body.action === 'create') {
      const session = {
        id: crypto.randomUUID(),
        label: String(body.label || '').trim().slice(0, 80) || 'Team Shooting · ' + new Date().toLocaleDateString(),
        createdAt: new Date().toISOString(),
        createdBy: 'Demo coach',
        status: 'active',
        goal,
        scores: {left: 0, right: 0},
      };
      saveShootingSessions([session, ...sessions]);
      return {session: structuredClone(session)};
    }

    const session = sessions.find(item => item.id === body.id);
    if (!session) throw new Error('Team Shooting session not found.');

    if (path === '/api/tiger-shooting-score') {
      const {side, delta} = body;
      if (!['left', 'right'].includes(side) || ![2, 3].includes(delta)) {
        throw new Error('Choose a side and a two- or three-point shot.');
      }
      if (session.status !== 'active') throw new Error('This session has finished.');
      session.scores[side] += delta;
      saveShootingSessions(sessions);
      return {id: session.id, side, score: session.scores[side]};
    }

    if (body.action === 'finish') {
      const {left, right} = session.scores;
      const total = left + right;
      if (session.status === 'active') {
        session.status = 'finished';
        session.finishedAt = new Date().toISOString();
        session.result = {left, right, total, goal, hitGoal: total >= goal};
        saveShootingSessions(sessions);
      }
      return {session: structuredClone(session), result: structuredClone(session.result)};
    }

    if (body.action === 'delete') {
      saveShootingSessions(sessions.filter(item => item.id !== session.id));
      return {ok:true, id:session.id};
    }
    throw new Error('Choose a Team Shooting action.');
  }

  async function handle(path, method, body, workspace, saveWorkspace) {
    if (path === '/api/tiger-shooting' || path === '/api/tiger-shooting-score') {
      return shootingRequest(path, method, body || {});
    }

    if (path === '/api/google-drive-config' && method === 'GET') {
      return {configured:false};
    }
    if (path === '/api/refresh' && method === 'POST') {
      return {
        updated:0, season:workspace.season,
        reports:[{source:'Demo data', message:'Season totals are based on the sample box scores and your edits.'}],
      };
    }

    if (
      (path === '/api/scouting-notebook' && method === 'DELETE') ||
      (path === '/api/opponent-roster/refresh' && method === 'POST')
    ) {
      const next = structuredClone(workspace);
      const team = next.opponentTeams?.find(item => item.id === body?.id);
      if (!team || team.practiceOnly) throw new Error('Team notebook not found.');

      if (method === 'DELETE') {
        next.opponentTeams = next.opponentTeams.filter(item => item.id !== team.id);
        const key = 'opp-' + team.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        next.deletedScoutingTeamIds = [...new Set([...(next.deletedScoutingTeamIds || []), team.id, key])];
        await saveWorkspace(next);
        return {ok:true};
      }

      const players = team.players?.length || 0;
      const message = players
        ? 'Loaded the roster saved in this demo workspace.'
        : 'Add players to fill out this team’s demo roster.';
      team.rosterCheckedAt = new Date().toISOString();
      team.rosterSyncMessage = message;
      await saveWorkspace(next);
      return {updated:0, players, message};
    }

    if (path === '/api/alumni-scan' && method === 'POST') {
      const next = structuredClone(workspace);
      const profile = next.collegeAlumni?.find(item => item.id === body?.profileId);
      if (!profile) throw new Error('Alumni profile not found.');
      const checkedAt = new Date().toISOString();
      profile.lastAttemptAt = checkedAt;
      profile.lastUpdated = checkedAt;
      await saveWorkspace(next);
      return {profile, updated:true, errors:[]};
    }

    throw new Error('This feature requires a staff account outside the demo.');
  }

  window.CoachXDemo = {prepare, handle};
})();
