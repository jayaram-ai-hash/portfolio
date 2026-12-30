create table admins(user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;
create function is_admin() returns boolean language sql security definer set search_path=public
as $$ select exists(select 1 from admins where user_id=auth.uid()) $$;

create table items(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in('hero','about','skills','projects','services','pricing','timeline','contact','social','seo')),
 data jsonb not null default '{}', position int not null default 0, published boolean not null default false);
create index on items(kind,position);
alter table items enable row level security;
create policy read_items on items for select using(published or is_admin());
create policy write_items on items for all using(is_admin()) with check(is_admin());

create table messages(id uuid primary key default gen_random_uuid(), name text, email text, subject text, budget text, details text, created_at timestamptz default now());
alter table messages enable row level security;
create policy admin_read on messages for select using(is_admin());
create policy admin_delete on messages for delete using(is_admin());

-- Only way for visitors to send a message: validated and rate limited on the server
create function submit_message(p_name text,p_email text,p_subject text,p_budget text,p_details text,p_trap text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if coalesce(p_trap,'')<>'' then return; end if;
 if coalesce(length(trim(p_name)),0) not between 2 and 100 or coalesce(length(p_email),0)>200
  or coalesce(p_email,'') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or coalesce(length(trim(p_subject)),0) not between 2 and 150
  or coalesce(length(p_budget),0)>100 or coalesce(length(trim(p_details)),0) not between 10 and 4000
 then raise exception 'Please check your details.'; end if;
 perform pg_advisory_xact_lock(1);
 if (select count(*) from messages where lower(email)=lower(p_email) and created_at>now()-interval '1 hour')>=3
  or (select count(*) from messages where created_at>now()-interval '1 minute')>=5
 then raise exception 'Too many messages. Please try later.'; end if;
 insert into messages(name,email,subject,budget,details) values(p_name,p_email,p_subject,p_budget,p_details);
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('media','media',true,3145728,array['image/jpeg','image/png','image/webp']);
create policy media_admin on storage.objects for all using(bucket_id='media' and is_admin()) with check(bucket_id='media' and is_admin());

insert into items(kind,data,published) values
('hero','{"name":"Jayaram Kabirath","headline":"Independent Freelancer & Digital Creator","text":"I design and build websites and digital content that help people present their work clearly.","availability":"Available for new projects"}',true),
('about','{"title":"About me","text":"Add your story here.","location":"Nepal"}',false),
('contact','{"location":"Nepal"}',true);
insert into items(kind,data,position,published)
select 'services',jsonb_build_object('title',t),n,false from unnest(array['Website Development','Landing Page Design','Portfolio Website Development','UI/UX Design','Website Maintenance','Video Editing','Digital Content Creation']) with ordinality as x(t,n);
insert into items(kind,data,position,published)
select 'pricing',jsonb_build_object('title',t,'text',d),n,false from (values('Basic','Small projects and essential features.',1),('Standard','Growing businesses needing more features.',2),('Premium','A complete solution with support.',3)) as x(t,d,n);
