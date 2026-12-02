import type { ParsedMatch, ParsedStanding } from '@/app/page';
import styles from './matches.module.css';

const GAME_TIMES = ['7PM', '8PM', '9PM', '10PM'];

interface MatchesProps {
  data: ParsedMatch[];
  activeTeam: string;
  teamList: string[];
  standings: ParsedStanding[];
}

function Matches({ data, activeTeam, teamList, standings }: MatchesProps) {
  const standingsMap = Object.fromEntries(
    standings.map(s => [s.team, s.weeklyWins]),
  );

  const parseTeams = (match: string): [string, string] | null => {
    const strSplit = match.split(' ');
    const team_1 = teamList[parseInt(strSplit[0]) - 1];
    const team_2 = teamList[parseInt(strSplit[2]) - 1];
    return team_1 && team_2 ? [team_1, team_2] : null;
  };

  // Standings "GAME N" columns count each team's own games, so byes shift them off the calendar
  const gameIndexes = new Map<string, number>();
  const gamesPlayed: Record<string, number> = {};
  [...data]
    .sort((a, b) => a.weekIndex - b.weekIndex)
    .forEach(week =>
      week.matches.forEach((m, slot) => {
        parseTeams(m)?.forEach(team => {
          gameIndexes.set(
            `${week.weekIndex}-${slot}-${team}`,
            gamesPlayed[team] ?? 0,
          );
          gamesPlayed[team] = (gamesPlayed[team] ?? 0) + 1;
        });
      }),
    );

  const winsFor = (team: string, weekIndex: number, slot: number) => {
    const game = gameIndexes.get(`${weekIndex}-${slot}-${team}`);
    return game === undefined ? undefined : standingsMap[team]?.[game];
  };

  // Renders whatever the sheet gives us; date text is unvalidated and may be typo'd
  const renderDate = (date: string) => {
    const tokens = date.trim().split(/\s+/);
    const month = tokens[0] ?? '';
    // First token containing a digit is the day, wherever it lands
    const day = parseInt(tokens.slice(1).find(t => /\d/.test(t)) ?? '', 10);

    return (
      <div className={styles.date}>
        <span className={styles.month}>{month.substring(0, 3)}</span>
        {!Number.isNaN(day) && (
          <span className={styles.day}>{day < 10 ? `0${day}` : day}</span>
        )}
      </div>
    );
  };

  // Function to return team names and score from match data
  const renderTeamNames = (match: string, weekIndex: number, slot: number) => {
    const teams = match ? parseTeams(match) : null;
    if (teams) {
      const [team_1, team_2] = teams;

      const team1Wins = winsFor(team_1, weekIndex, slot);
      const team2Wins = winsFor(team_2, weekIndex, slot);
      const hasScore = team1Wins !== undefined && team2Wins !== undefined;

      return (
        <div className={styles['teams']}>
          <div
            className={styles['team']}
            data-active={team_1 === activeTeam ? 'true' : 'false'}
          >
            {team_1}
            {hasScore && (
              <div className={styles['score']}>
                {team1Wins} - {team2Wins}
              </div>
            )}
          </div>
          <div
            className={styles['team']}
            data-active={team_2 === activeTeam ? 'true' : 'false'}
          >
            {team_2}
            {hasScore && (
              <div className={styles.score}>
                {team2Wins} - {team1Wins}
              </div>
            )}
          </div>
        </div>
      );
    } else {
      return '';
    }
  };

  return (
    <ul className={styles['matches']}>
      {data.map((match, index) => (
        <li className={styles['matches-item']} key={index}>
          {renderDate(match.date)}
          {match.matches.some(Boolean) ? (
            <div className={styles.games}>
              {match.matches.map((m, i) =>
                renderTeamNames(m, match.weekIndex, i) ? (
                  <div className={styles.game} key={i}>
                    <div className={styles.time}>{GAME_TIMES[i]}</div>
                    {renderTeamNames(m, match.weekIndex, i)}
                  </div>
                ) : null,
              )}
            </div>
          ) : (
            <p>Playoffs TBD</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default Matches;
