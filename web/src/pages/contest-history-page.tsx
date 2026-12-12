import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useNavigate} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getAllContests, getResultsForContestName } from '../api/rest';
import { Contest, isInternational, matchesSubject } from '../model/contest';
import { useSubject } from '../common/subject';
import { Result, getMedalClass } from '../model/result';
import { CONTEST_DEFAULT_HISTORY, GRADE_INTERNATIONAL } from '../constants';
import { InfoTooltip, Loading, MedalTally, MetaTags } from '../common/components';
import { MedalChart, toMedalChartEntries } from '../common/components/medal-chart';
import { NotFoundPanel } from '../common/components/NotFoundPanel';import './contest-history-page.css';

interface Edition {
    contest: Contest;
    results: Result[];
}

export const ContestHistoryPage = () => {
    const { name: nameParam } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [results, setResults] = useState<Result[]>([]);
    const [contests, setContests] = useState<Contest[] | null>(null);
    const [loading, setLoading] = useState(true);
    const { subject } = useSubject();

    useEffect(() => {
        getAllContests()
            .then(setContests)
            .catch(() => setContests([]));
    }, []);

    const names = useMemo(() => contests === null ? [] :
            Array.from(new Set(contests.filter(c => isInternational(c) && matchesSubject(c, subject))
                .map(contest => contest.name)))
                .sort()
        , [contests, subject]);

    const name = names.length === 0 ? undefined :
        (nameParam && names.includes(nameParam) ? nameParam : CONTEST_DEFAULT_HISTORY[subject!] ?? names[0]);

    useEffect(() => {
        if (!name) return;

        if (name !== nameParam) {
            navigate(`/history/${encodeURIComponent(name)}`, { replace: true });
        } else {
            setLoading(true);
            getResultsForContestName(name)
                .then(setResults)
                .catch(() => setResults([]))
                .finally(() => setLoading(false));
        }
    }, [name, nameParam]);

    /* One call returns every edition; the nested contest on each result is
       enough to group them, newest first. */
    const editions = useMemo(() => {
        const byContest = new Map<number, Edition>();
        results.forEach(result => {
            const edition = byContest.get(result.contest.id);
            if (edition) edition.results.push(result);
            else byContest.set(result.contest.id, { contest: result.contest, results: [result] });
        });
        return [...byContest.values()].sort((a, b) => b.contest.year - a.contest.year);
    }, [results]);

    const chartEntries = useMemo(() => toMedalChartEntries(results), [results]);

    const selector = (
        <div className='history-selector'>
            {names.map(other => other === name
                ? <span key={other} className='history-selected'>{other}</span>
                : <Link key={other} to={`/history/${other}`}>{other}</Link>
            )}
        </div>
    );

    if (loading || contests === null) {
        return <>
            <MetaTags title={t('ContestHistory', { name })} description={t('meta.contest_history', { name })} />
            <Loading />
        </>;
    }

    if (!editions.length) {
        return <NotFoundPanel messageKey={'ContestNotFound'} />;
    }

    return <>
        <MetaTags title={t('ContestHistory', { name })} description={t('meta.contest_history', { name })} />
        <div className='panel'>
            <p className='title'>
                <span>{t('ContestHistory', { name })}</span>
                <InfoTooltip translationKey='tooltip.firstTeamOnly' />
            </p>
            {selector}
        </div>
        <div className='panel'>
            <p className='subtitle'>{t('MedalEvolution')}</p>
            <MedalChart entries={chartEntries} />
            <MedalTally entries={chartEntries} />
        </div>
        <table>
            <colgroup>
                <col className='year' />
                <col className='place' />
                <col className='name' />
                <col className='grade' />
                <col className='score' />
                <col className='medal' />
            </colgroup>
            <tbody>
                <tr>
                    <th>{t('Year')}</th>
                    <th>{t('Place')}</th>
                    <th>{t('Name')}</th>
                    <th>{t('Grade')}</th>
                    <th>{t('Score')}</th>
                    <th>{t('Medal')}</th>
                </tr>
                {editions.map(({ contest, results: editionResults }) =>
                    editionResults.map((result, index) => (
                        <tr key={result.id} className={getMedalClass(result.medal)}>
                            {index === 0 && (
                                <td className='history-year' rowSpan={editionResults.length}>
                                    <Link className='link-bold' to={`/contest/${contest.id}/${GRADE_INTERNATIONAL}`}>
                                        {contest.year}
                                    </Link>
                                </td>
                            )}
                            <td>{result.place}</td>
                            <td><Link to={`/person/${result.person.id}`}>{result.person.name}</Link></td>
                            <td>{contest.year - result.person.schoolYear}</td>
                            <td>{result.score}</td>
                            <td>{result.medal ? t(`Medal.${result.medal}`) : ''}</td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    </>;
}
