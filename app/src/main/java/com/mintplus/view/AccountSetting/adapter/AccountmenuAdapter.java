package com.mintplus.view.AccountSetting.adapter;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.R;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.di.listeners.onCategoryClick;

import java.util.ArrayList;

public class AccountmenuAdapter extends RecyclerView.Adapter<AccountmenuAdapter.MyViewHolder> {

    private ArrayList<AccountMenuResponse.AccountMenus> mAccountMenusList = new ArrayList<>();
    private onCategoryClick mOnCategoryClick;

    public AccountmenuAdapter(ArrayList<AccountMenuResponse.AccountMenus> aAccountMenusList, onCategoryClick mOnCategoryClick) {
        this.mAccountMenusList = aAccountMenusList;
        this.mOnCategoryClick = mOnCategoryClick;
    }

    @NonNull
    @Override
    public MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.accountmenu_item, parent, false);
        return new MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull MyViewHolder holder, int position) {

        holder.mMenuName.setText(mAccountMenusList.get(position).menuname);
        setMenuIcon(mAccountMenusList.get(position).menucode, holder.mMenuIcon);
    }

    private void setMenuIcon(String aMenuCode, AppCompatImageView mMenuIcon) {
        switch (aMenuCode) {
            case "FAV":
                Glide.with(mMenuIcon).load(R.drawable.ic_favourite).into(mMenuIcon);
                break;
            case "INVF":
                Glide.with(mMenuIcon).load(R.drawable.ic_refer).into(mMenuIcon);
                break;
            case "MNO":
                Glide.with(mMenuIcon).load(R.drawable.ic_defaultnotification).into(mMenuIcon);
                break;
            case "SHA":
                Glide.with(mMenuIcon).load(R.drawable.ic_location).into(mMenuIcon);
                break;
            case "LOG":
                Glide.with(mMenuIcon).load(R.drawable.ic_exit).into(mMenuIcon);
                break;
            case "ABT":
                Glide.with(mMenuIcon).load(R.drawable.ic_info).into(mMenuIcon);
                break;
            case "HAS":
                Glide.with(mMenuIcon).load(R.drawable.ic_help).into(mMenuIcon);
                break;
        }
    }


    @Override
    public int getItemCount() {
        return mAccountMenusList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        RelativeLayout mParentLayout;
        AppCompatTextView mMenuName;
        AppCompatImageView mMenuIcon;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mMenuName = itemView.findViewById(R.id.menuname);
            mMenuIcon = itemView.findViewById(R.id.menuicon);
            mParentLayout = itemView.findViewById(R.id.parentlayout);
            mParentLayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            mOnCategoryClick.onCategoryClick(getAdapterPosition());
        }
    }
}
