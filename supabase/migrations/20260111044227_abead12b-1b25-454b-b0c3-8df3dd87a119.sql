-- Make the user-uploads bucket private
UPDATE storage.buckets SET public = false WHERE id = 'user-uploads';

-- Drop the overly permissive public access policy
DROP POLICY IF EXISTS "Public can view uploaded files" ON storage.objects;

-- Create a policy that only allows users to view their own uploaded files
CREATE POLICY "Users can view their own uploads" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'user-uploads' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );