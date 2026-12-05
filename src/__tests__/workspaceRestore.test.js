import { renderHook, act } from '@testing-library/react';
import useCareerStore from '../hooks/useCareerStore';
import { CAREER_PROFILE_STORAGE_KEY, createEmptyCareerProfile } from '../utils/careerProfile';
import { emptyApplication, emptyStory } from '../utils/careerWorkspace';

test('replacing a master resume preserves application and interview records', () => {
  localStorage.clear();
  const career = createEmptyCareerProfile();
  career.applications = [{ ...emptyApplication(), id:'app', company:'Example', role:'Engineer', updatedAt:new Date().toISOString() }];
  career.interviewStories = [{ ...emptyStory(), id:'story', title:'Launch', updatedAt:new Date().toISOString() }];
  localStorage.setItem(CAREER_PROFILE_STORAGE_KEY, JSON.stringify(career));
  const { result } = renderHook(() => useCareerStore());
  const imported = createEmptyCareerProfile();
  imported.profile.fullName = 'Updated profile';
  act(() => { expect(result.current.restore(imported, { preserveDrafts:true })).toBe(true); });
  expect(result.current.careerProfile.profile.fullName).toBe('Updated profile');
  expect(result.current.careerProfile.applications).toEqual(career.applications);
  expect(result.current.careerProfile.interviewStories).toEqual(career.interviewStories);
});
