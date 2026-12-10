import { supabase, type Creator } from '@/lib/supabase';

// Stable id for the built-in sandbox creator. The Model Portal falls back to
// it when no roster creator is selected, so preview pages are never blocked.
export const SANDBOX_CREATOR_ID = 'sandbox-preview-model';

export interface NewCreatorInput {
  display_name: string;
  handle: string;
  email: string;
  onboarding_progress: number;
  stage: Creator['stage'];
}

export async function loadCreators(): Promise<{
  creators: Creator[];
  source: 'supabase' | 'local' | 'merged';
}> {
  const { data, error } = await supabase
    .from('creators')
    .select('*')
    .order('created_at', { ascending: true });
  if (error || !data) return { creators: [], source: 'local' };
  return { creators: data as Creator[], source: 'local' };
}

export async function insertCreator(input: NewCreatorInput): Promise<Creator | null> {
  const { data } = await supabase.from('creators').insert(input).select().single();
  return (data as Creator) ?? null;
}

export async function updateCreator(
  id: string,
  patch: Partial<NewCreatorInput>
): Promise<Creator | null> {
  const { data } = await supabase
    .from('creators')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  return (data as Creator) ?? null;
}
