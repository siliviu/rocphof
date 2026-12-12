import {useTranslation} from 'react-i18next';
import {SUBJECTS, SUBJECTS_AGGREGATE} from '../../constants';
import {useSubject} from '../subject';
import '../styles/segmented.css';

/* Site-wide switch between Informatics, Maths and both, shown under the title
   in the top panel on every page. Buttons rather than links, since the choice is not part
   of the page's URL. */

interface SubjectSelectorParams {
    aggregate: boolean;
}

export const SubjectSelector = ({aggregate}: SubjectSelectorParams) => {
    const {t} = useTranslation();
    const {subject, setSubject} = useSubject();
    const subjects = aggregate ? SUBJECTS_AGGREGATE : SUBJECTS;
    return (
        <div className='segmented' role='radiogroup' aria-label={t('Subject.label')}>
            {subjects.map(option => (
                <button
                    key={option}
                    type='button'
                    role='radio'
                    aria-checked={option === subject}
                    className={option === subject ? 'segmented-option segmented-selected' : 'segmented-option'}
                    onClick={() => setSubject(option)}
                >
                    {t(`Subject.${option}`)}
                </button>
            ))}
        </div>
    );
};
