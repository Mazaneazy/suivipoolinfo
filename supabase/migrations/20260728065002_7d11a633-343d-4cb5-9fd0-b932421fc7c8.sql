
CREATE POLICY "Lire pièces jointes" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'intervention-attachments');
CREATE POLICY "Uploader pièces jointes" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'intervention-attachments' AND owner = auth.uid());
CREATE POLICY "Supprimer ses pièces jointes" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'intervention-attachments' AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin')));
